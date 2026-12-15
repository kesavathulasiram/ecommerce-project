package ecommerce_backend.service;

import ecommerce_backend.dto.DashboardResponse;
import ecommerce_backend.model.Order;
import ecommerce_backend.model.OrderStatusEvent;
import ecommerce_backend.model.Product;
import ecommerce_backend.repository.OrderRepository;
import ecommerce_backend.repository.ProductRepository;
import ecommerce_backend.repository.UserRepository;
import org.bson.Document;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.aggregation.Aggregation;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.YearMonth;
import java.time.ZoneId;
import java.time.format.TextStyle;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class DashboardService {

    private static final ZoneId ZONE = ZoneId.of("Asia/Kolkata");

    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final OrderRepository orderRepository;
    private final MongoTemplate mongoTemplate;

    public DashboardService(ProductRepository productRepository,
                            UserRepository userRepository,
                            OrderRepository orderRepository,
                            MongoTemplate mongoTemplate) {
        this.productRepository = productRepository;
        this.userRepository = userRepository;
        this.orderRepository = orderRepository;
        this.mongoTemplate = mongoTemplate;
    }

    public DashboardResponse getDashboard() {

        // Order counts per status (cheap count queries)
        Map<String, Long> ordersByStatus = new LinkedHashMap<>();
        for (String status : List.of(Order.PLACED, Order.SHIPPED, Order.DELIVERED, Order.CANCELLED)) {
            ordersByStatus.put(status, orderRepository.countByStatus(status));
        }

        // Revenue = delivered orders (cash on delivery: money is only earned once delivered)
        List<Order> delivered = orderRepository.findByStatus(Order.DELIVERED);
        double revenue = delivered.stream().mapToDouble(o -> o.getTotalAmount() == null ? 0 : o.getTotalAmount()).sum();

        double pending = 0;
        for (String status : List.of(Order.PLACED, Order.SHIPPED)) {
            pending += orderRepository.findByStatus(status).stream()
                    .mapToDouble(o -> o.getTotalAmount() == null ? 0 : o.getTotalAmount())
                    .sum();
        }

        long lowStock = mongoTemplate.count(new Query(Criteria.where("stock").gt(0).lte(5)), Product.class);
        long outOfStock = mongoTemplate.count(new Query(Criteria.where("stock").lte(0)), Product.class);

        List<DashboardResponse.RecentOrder> recent = orderRepository
                .findAll(PageRequest.of(0, 5, Sort.by(Sort.Direction.DESC, "id")))
                .getContent().stream()
                .map(o -> new DashboardResponse.RecentOrder(
                        o.getId(),
                        o.getCustomerName(),
                        o.getTotalAmount() == null ? 0 : o.getTotalAmount(),
                        o.getStatus(),
                        o.getCreatedAt() == null ? null : o.getCreatedAt().toString()))
                .toList();

        return new DashboardResponse(
                productRepository.count(),
                userRepository.count(),
                orderRepository.count(),
                round(revenue),
                round(pending),
                lowStock,
                outOfStock,
                ordersByStatus,
                categoryBreakdown(),
                monthlyRevenue(delivered),
                recent
        );
    }

    private List<DashboardResponse.NameValue> categoryBreakdown() {
        Aggregation aggregation = Aggregation.newAggregation(Aggregation.group("category").count().as("count"));

        List<Document> rows = mongoTemplate.aggregate(aggregation, Product.class, Document.class).getMappedResults();

        List<DashboardResponse.NameValue> result = new ArrayList<>();
        for (Document row : rows) {
            Object name = row.get("_id");
            Object count = row.get("count");
            result.add(new DashboardResponse.NameValue(
                    name == null || name.toString().isBlank() ? "Uncategorized" : name.toString(),
                    count instanceof Number number ? number.longValue() : 0L));
        }

        result.sort((a, b) -> Long.compare(b.value(), a.value()));
        return result;
    }

    /** Revenue of delivered orders for each of the last 6 months (oldest first). */
    private List<DashboardResponse.MonthRevenue> monthlyRevenue(List<Order> delivered) {
        YearMonth current = YearMonth.now(ZONE);

        Map<YearMonth, Double> totals = new LinkedHashMap<>();
        for (int i = 5; i >= 0; i--) {
            totals.put(current.minusMonths(i), 0.0);
        }

        for (Order order : delivered) {
            Instant when = deliveredAt(order);
            if (when == null || order.getTotalAmount() == null) {
                continue;
            }
            YearMonth month = YearMonth.from(when.atZone(ZONE));
            if (totals.containsKey(month)) {
                totals.merge(month, order.getTotalAmount(), Double::sum);
            }
        }

        List<DashboardResponse.MonthRevenue> result = new ArrayList<>();
        totals.forEach((month, value) -> result.add(new DashboardResponse.MonthRevenue(
                month.getMonth().getDisplayName(TextStyle.SHORT, Locale.ENGLISH) + " " + String.format("%02d", month.getYear() % 100),
                round(value))));
        return result;
    }

    private Instant deliveredAt(Order order) {
        if (order.getHistory() != null) {
            for (OrderStatusEvent event : order.getHistory()) {
                if (Order.DELIVERED.equals(event.status()) && event.at() != null) {
                    return event.at();
                }
            }
        }
        return order.getCreatedAt();
    }

    private double round(double value) {
        return Math.round(value * 100.0) / 100.0;
    }
}
