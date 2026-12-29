package ecommerce_backend.service;

import ecommerce_backend.dto.CouponRequest;
import ecommerce_backend.exception.ApiException;
import ecommerce_backend.model.Coupon;
import ecommerce_backend.model.Order;
import ecommerce_backend.repository.CouponRepository;
import ecommerce_backend.repository.OrderRepository;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.List;
import java.util.Locale;

@Service
public class CouponService {

    public record Applied(Coupon coupon, double discount) {
    }

    private final CouponRepository repository;
    private final OrderRepository orderRepository;
    private final MongoTemplate mongoTemplate;

    public CouponService(CouponRepository repository, OrderRepository orderRepository, MongoTemplate mongoTemplate) {
        this.repository = repository;
        this.orderRepository = orderRepository;
        this.mongoTemplate = mongoTemplate;
    }

    public static String normalize(String code) {
        return code == null ? "" : code.trim().toUpperCase(Locale.ROOT);
    }

    /** Pure calculation (no database): the discount is never more than the subtotal. */
    public static double computeDiscount(Coupon coupon, double subtotal) {
        BigDecimal base = BigDecimal.valueOf(subtotal);
        BigDecimal discount;

        if (Coupon.PERCENT.equals(coupon.getType())) {
            discount = base.multiply(BigDecimal.valueOf(coupon.getValue())).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
            if (coupon.getMaxDiscount() != null && coupon.getMaxDiscount() > 0) {
                discount = discount.min(BigDecimal.valueOf(coupon.getMaxDiscount()));
            }
        } else {
            discount = BigDecimal.valueOf(coupon.getValue());
        }

        return discount.min(base).max(BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP).doubleValue();
    }

    /** Checks every rule and returns the discount, or throws a clear message. */
    public Applied evaluate(String rawCode, double subtotal, String userId) {
        Coupon coupon = repository.findByCodeIgnoreCase(normalize(rawCode));

        if (coupon == null || !coupon.isActive()) {
            throw ApiException.badRequest("This coupon code is not valid");
        }
        if (coupon.getExpiresAt() != null && coupon.getExpiresAt().isBefore(Instant.now())) {
            throw ApiException.badRequest("This coupon has expired");
        }
        if (coupon.getMinOrderAmount() != null && subtotal < coupon.getMinOrderAmount()) {
            throw ApiException.badRequest("Add items worth Rs. " + coupon.getMinOrderAmount().longValue() + " or more to use this coupon");
        }
        if (coupon.getUsageLimit() != null && coupon.getUsedCount() >= coupon.getUsageLimit()) {
            throw ApiException.badRequest("This coupon has been fully used");
        }

        int perUser = coupon.getPerUserLimit() == null ? 1 : coupon.getPerUserLimit();
        if (perUser > 0 && orderRepository.countByUserIdAndCouponCodeAndStatusNot(userId, coupon.getCode(), Order.CANCELLED) >= perUser) {
            throw ApiException.badRequest("You have already used this coupon");
        }

        double discount = computeDiscount(coupon, subtotal);

        if (discount <= 0) {
            throw ApiException.badRequest("This coupon gives no discount on your cart");
        }

        return new Applied(coupon, discount);
    }

    /** Atomically takes one use of the coupon. Returns false when the usage limit was just reached. */
    public boolean reserve(String code) {
        Criteria criteria = Criteria.where("code").is(code);
        Coupon current = repository.findByCodeIgnoreCase(code);

        if (current != null && current.getUsageLimit() != null) {
            criteria = criteria.and("usedCount").lt(current.getUsageLimit());
        }

        Coupon updated = mongoTemplate.findAndModify(new Query(criteria), new Update().inc("usedCount", 1),
                FindAndModifyOptions.options().returnNew(true), Coupon.class);

        return updated != null;
    }

    public void release(String code) {
        if (code == null) {
            return;
        }
        mongoTemplate.updateFirst(new Query(Criteria.where("code").is(code).and("usedCount").gt(0)),
                new Update().inc("usedCount", -1), Coupon.class);
    }

    // ---------------------------------------------------------------- admin

    public List<Coupon> listAll() {
        return repository.findAll();
    }

    public List<Coupon> publicOffers() {
        return repository.findByActiveTrueAndPublicOfferTrue().stream()
                .filter(c -> c.getExpiresAt() == null || c.getExpiresAt().isAfter(Instant.now()))
                .toList();
    }

    public Coupon create(CouponRequest request) {
        String code = normalize(request.code());

        if (repository.findByCodeIgnoreCase(code) != null) {
            throw ApiException.conflict("A coupon with this code already exists");
        }

        Coupon coupon = new Coupon();
        coupon.setCode(code);
        coupon.setCreatedAt(Instant.now());
        apply(coupon, request);
        return repository.save(coupon);
    }

    public Coupon update(String id, CouponRequest request) {
        Coupon coupon = repository.findById(id).orElseThrow(() -> ApiException.notFound("Coupon not found"));
        String code = normalize(request.code());

        Coupon other = repository.findByCodeIgnoreCase(code);
        if (other != null && !other.getId().equals(id)) {
            throw ApiException.conflict("A coupon with this code already exists");
        }

        coupon.setCode(code);
        apply(coupon, request);
        return repository.save(coupon);
    }

    public void delete(String id) {
        if (!repository.existsById(id)) {
            throw ApiException.notFound("Coupon not found");
        }
        repository.deleteById(id);
    }

    private void apply(Coupon coupon, CouponRequest r) {
        if (Coupon.PERCENT.equals(r.type()) && r.value() > 100) {
            throw ApiException.badRequest("A percentage discount cannot be more than 100");
        }
        coupon.setDescription(r.description());
        coupon.setType(r.type());
        coupon.setValue(r.value());
        coupon.setMinOrderAmount(r.minOrderAmount());
        coupon.setMaxDiscount(r.maxDiscount());
        coupon.setExpiresAt(r.expiresAt());
        coupon.setUsageLimit(r.usageLimit());
        coupon.setPerUserLimit(r.perUserLimit());
        coupon.setActive(r.active() == null || r.active());
        coupon.setPublicOffer(Boolean.TRUE.equals(r.publicOffer()));
    }
}
