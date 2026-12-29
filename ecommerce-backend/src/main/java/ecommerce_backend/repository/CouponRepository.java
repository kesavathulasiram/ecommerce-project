package ecommerce_backend.repository;

import ecommerce_backend.model.Coupon;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface CouponRepository extends MongoRepository<Coupon, String> {
    Coupon findByCodeIgnoreCase(String code);

    List<Coupon> findByActiveTrueAndPublicOfferTrue();
}
