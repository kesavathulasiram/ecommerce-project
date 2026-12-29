package ecommerce_backend.service;

import ecommerce_backend.exception.ApiException;
import ecommerce_backend.model.InventoryLog;
import ecommerce_backend.model.Order;
import ecommerce_backend.model.OrderItem;
import ecommerce_backend.model.Product;
import ecommerce_backend.model.ReturnRequest;
import ecommerce_backend.model.User;
import ecommerce_backend.repository.InventoryLogRepository;
import ecommerce_backend.repository.OrderItemRepository;
import ecommerce_backend.repository.OrderRepository;
import ecommerce_backend.repository.ProductRepository;
import ecommerce_backend.repository.ReturnRequestRepository;
import ecommerce_backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.time.format.TextStyle;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Inventory, customers, categories and sales reports. Everything is calculated from the real database. */
@Service
public class AdminService {

    private static final ZoneId ZONE = ZoneId.of("Asia/Kolkata");

    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final InventoryLogRepository inventoryLogRepository;
    private final ReturnRequestRepository returnRepository;
    private final MongoTemplate mongoTemplate;
    private final int lowStockThreshold;

    public AdminService(ProductRepository productRepository,
                        UserRepository userRepository,
                        OrderRepository orderRepository,
                        OrderItemRepository orderItemRepository,
                        InventoryLogRepository inventoryLogRepository,
                        ReturnRequestRepository returnRepository,
                        MongoTemplate mongoTemplate,
                        @Value("${app.shop.low-stock-threshold:5}") int lowStockThreshold) {
        this.productRepository = productRepository;
        this.userRepository = userRepository;
        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.inventoryLogRepository = inventoryLogRepository;
        this.returnRepository = returnRepository;
        this.mongoTemplate = mongoTemplate;
        this.lowStockThreshold = lowStockThreshold;
    }

    // ------------------------------------------------------------------ inventory

    public static String stockLevel(Integer stock, int threshold) {
        if (stock == null) {
            return "UNTRACKED";
        }
        if (stock <= 0) {
            return "OUT";
        }
        return stock <= threshold ? "LOW" : "OK";
    }

    public List<Map<String, Object>> inventory(Integer threshold, boolean alertsOnly) {
        int limit = threshold == null ? lowStockThreshold : threshold;

        return productRepository.findAll().stream()
                .map(p -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("id", p.getId());
                    row.put("name", p.getName());
                    row.put("category", p.getCategory());
                    row.put("price", p.getPrice());
                    row.put("stock", p.getStock());
                    row.put("level", stockLevel(p.getStock(), limit));
                    return row;
                })
                .filter(row -> !alertsOnly || "OUT".equals(row.get("level")) || "LOW".equals(row.get("level")))
                .sorted(Comparator.comparing((Map<String, Object> row) -> row.get("stock") == null ? Integer.MAX_VALUE : (Integer) row.get("stock")))
                .toList();
    }

    public Product setStock(String productId, int newStock, String reason, String adminId) {
        if (newStock < 0 || newStock > 1_000_000) {
            throw ApiException.badRequest("Stock must be between 0 and 1,000,000");
        }

        Product product = productRepository.findById(productId).orElseThrow(() -> ApiException.notFound("Product not found"));
        Integer old = product.getStock();

        product.setStock(newStock);
        Product saved = productRepository.save(product);

        InventoryLog log = new InventoryLog();
        log.setProductId(productId);
        log.setProductName(product.getName());
        log.setOldStock(old);
        log.setNewStock(newStock);
        log.setReason(reason == null || reason.isBlank() ? "Manual adjustment" : reason.trim());
        log.setAdminId(adminId);
        log.setCreatedAt(Instant.now());
        inventoryLogRepository.save(log);

        return saved;
    }

    public List<InventoryLog> inventoryLog() {
        return inventoryLogRepository.findTop100ByOrderByCreatedAtDesc();
    }

    // ------------------------------------------------------------------ categories

    public List<Map<String, Object>> categories() {
        Map<String, Long> counts = productRepository.findAll().stream()
                .collect(Collectors.groupingBy(p -> p.getCategory() == null || p.getCategory().isBlank() ? "Uncategorized" : p.getCategory(),
                        Collectors.counting()));

        return counts.entrySet().stream()
                .sorted(Map.Entry.comparingByKey(String.CASE_INSENSITIVE_ORDER))
                .map(e -> Map.<String, Object>of("name", e.getKey(), "products", e.getValue()))
                .toList();
    }

    /** Renames a category on every product. Renaming into an existing name merges the two categories. */
    public long renameCategory(String from, String to) {
        String target = to == null ? "" : to.trim();

        if (from == null || from.isBlank() || target.isEmpty() || target.length() > 60) {
            throw ApiException.badRequest("Both category names are required (max 60 characters)");
        }

        Criteria match = "Uncategorized".equals(from)
                ? new Criteria().orOperator(Criteria.where("category").is(null), Criteria.where("category").is(""))
                : Criteria.where("category").is(from);

        return mongoTemplate.updateMulti(new Query(match), new Update().set("category", target), Product.class).getModifiedCount();
    }

    // ------------------------------------------------------------------ customers

    public List<Map<String, Object>> customers() {
        Map<String, List<Order>> ordersByUser = orderRepository.findAll().stream()
                .filter(o -> o.getUserId() != null)
                .collect(Collectors.groupingBy(Order::getUserId));

        List<Map<String, Object>> rows = new ArrayList<>();

        for (User user : userRepository.findAll()) {
            List<Order> orders = ordersByUser.getOrDefault(user.getId(), List.of());
            double spent = orders.stream().filter(o -> Order.DELIVERED.equals(o.getStatus()))
                    .mapToDouble(o -> o.getTotalAmount() == null ? 0 : o.getTotalAmount()).sum();

            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", user.getId());
            row.put("name", user.getName());
            row.put("email", user.getEmail());
            row.put("phone", user.getPhone());
            row.put("role", user.getRole());
            row.put("emailVerified", user.isEmailVerifiedOrLegacy());
            row.put("phoneVerified", Boolean.TRUE.equals(user.getPhoneVerified()));
            row.put("createdAt", user.getCreatedAt() == null ? null : user.getCreatedAt().toString());
            row.put("orders", orders.size());
            row.put("totalSpent", round(spent));
            rows.add(row);
        }

        rows.sort(Comparator.comparing((Map<String, Object> r) -> String.valueOf(r.get("name")), String.CASE_INSENSITIVE_ORDER));
        return rows;
    }

    // ------------------------------------------------------------------ reports

    /** Orders that count as real sales: not cancelled and not waiting for an online payment. */
    static boolean isSale(Order o) {
        return !Order.CANCELLED.equals(o.getStatus()) && !Order.PENDING_PAYMENT.equals(o.getStatus());
    }

    public Map<String, Object> report(LocalDate from, LocalDate to) {
        if (to == null) {
            to = LocalDate.now(ZONE);
        }
        if (from == null) {
            from = to.minusDays(29);
        }
        if (from.isAfter(to) || from.plusDays(800).isBefore(to)) {
            throw ApiException.badRequest("Choose a valid date range (at most about 2 years)");
        }

        Instant start = from.atStartOfDay(ZONE).toInstant();
        Instant end = to.plusDays(1).atStartOfDay(ZONE).toInstant();

        List<Order> inRange = mongoTemplate.find(
                new Query(Criteria.where("createdAt").gte(start).lt(end)), Order.class);
        List<Order> sales = inRange.stream().filter(AdminService::isSale).toList();

        double gross = sum(sales);
        double delivered = sum(sales.stream().filter(o -> Order.DELIVERED.equals(o.getStatus())).toList());
        double refunds = inRange.stream()
                .filter(o -> Order.REFUND_PROCESSED.equals(o.getRefundStatus()) || Order.REFUND_PENDING.equals(o.getRefundStatus()) || Order.REFUND_MANUAL.equals(o.getRefundStatus()))
                .mapToDouble(o -> o.getRefundAmount() == null ? 0 : o.getRefundAmount()).sum();

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("orders", sales.size());
        summary.put("grossSales", round(gross));
        summary.put("deliveredRevenue", round(delivered));
        summary.put("refunds", round(refunds));
        summary.put("netRevenue", round(delivered - refunds));
        summary.put("averageOrderValue", sales.isEmpty() ? 0 : round(gross / sales.size()));
        summary.put("cancelledOrders", inRange.stream().filter(o -> Order.CANCELLED.equals(o.getStatus())).count());
        summary.put("newCustomers", mongoTemplate.count(new Query(Criteria.where("createdAt").gte(start).lt(end)), User.class));

        Map<String, Long> statusCounts = inRange.stream().collect(Collectors.groupingBy(Order::getStatus, LinkedHashMap::new, Collectors.counting()));
        Map<String, Long> paymentSplit = sales.stream().collect(Collectors.groupingBy(
                o -> o.getPaymentMethod() == null ? Order.COD : o.getPaymentMethod(), LinkedHashMap::new, Collectors.counting()));

        Map<String, Long> returns = mongoTemplate.find(new Query(Criteria.where("createdAt").gte(start).lt(end)), ReturnRequest.class).stream()
                .collect(Collectors.groupingBy(ReturnRequest::getStatus, LinkedHashMap::new, Collectors.counting()));

        // Product performance
        Map<String, Order> saleById = sales.stream().collect(Collectors.toMap(Order::getId, Function.identity()));
        List<OrderItem> items = saleById.isEmpty() ? List.of() : orderItemRepository.findByOrderIdIn(saleById.keySet());

        Map<String, double[]> perProduct = new HashMap<>(); // [units, revenue]
        Map<String, String> names = new HashMap<>();
        for (OrderItem item : items) {
            double[] row = perProduct.computeIfAbsent(item.getProductId(), k -> new double[2]);
            row[0] += item.getQuantity();
            row[1] += (item.getPrice() == null ? 0 : item.getPrice()) * item.getQuantity();
            names.putIfAbsent(item.getProductId(), item.getProductName() == null ? "Product" : item.getProductName());
        }

        List<Map<String, Object>> topProducts = perProduct.entrySet().stream()
                .sorted((a, b) -> Double.compare(b.getValue()[1], a.getValue()[1]))
                .limit(10)
                .map(e -> Map.<String, Object>of("productId", e.getKey(), "name", names.get(e.getKey()),
                        "units", (long) e.getValue()[0], "revenue", round(e.getValue()[1])))
                .toList();

        Map<String, String> categoryOf = productRepository.findAllById(perProduct.keySet()).stream()
                .collect(Collectors.toMap(Product::getId, p -> p.getCategory() == null || p.getCategory().isBlank() ? "Uncategorized" : p.getCategory()));
        Map<String, Double> categorySales = new LinkedHashMap<>();
        perProduct.forEach((productId, row) -> categorySales.merge(categoryOf.getOrDefault(productId, "Uncategorized"), row[1], Double::sum));
        List<Map<String, Object>> categories = categorySales.entrySet().stream()
                .sorted((a, b) -> Double.compare(b.getValue(), a.getValue()))
                .map(e -> Map.<String, Object>of("name", e.getKey(), "revenue", round(e.getValue())))
                .toList();

        Map<String, Object> report = new LinkedHashMap<>();
        report.put("from", from.toString());
        report.put("to", to.toString());
        report.put("summary", summary);
        report.put("ordersByStatus", statusCounts);
        report.put("paymentMethods", paymentSplit);
        report.put("returnsByStatus", returns);
        report.put("topProducts", topProducts);
        report.put("categorySales", categories);
        report.put("monthly", monthly());
        report.put("lowStockProducts", inventory(null, true).size());
        return report;
    }

    /** Last 12 months, oldest first, regardless of the chosen date range. */
    private List<Map<String, Object>> monthly() {
        YearMonth current = YearMonth.now(ZONE);
        Instant start = current.minusMonths(11).atDay(1).atStartOfDay(ZONE).toInstant();

        List<Order> orders = mongoTemplate.find(new Query(Criteria.where("createdAt").gte(start)), Order.class).stream()
                .filter(AdminService::isSale).toList();

        Map<YearMonth, double[]> buckets = new LinkedHashMap<>(); // [orders, gross, delivered]
        for (int i = 11; i >= 0; i--) {
            buckets.put(current.minusMonths(i), new double[3]);
        }

        for (Order order : orders) {
            if (order.getCreatedAt() == null || order.getTotalAmount() == null) {
                continue;
            }
            double[] bucket = buckets.get(YearMonth.from(order.getCreatedAt().atZone(ZONE)));
            if (bucket != null) {
                bucket[0] += 1;
                bucket[1] += order.getTotalAmount();
                if (Order.DELIVERED.equals(order.getStatus())) {
                    bucket[2] += order.getTotalAmount();
                }
            }
        }

        List<Map<String, Object>> rows = new ArrayList<>();
        buckets.forEach((month, b) -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("month", month.getMonth().getDisplayName(TextStyle.SHORT, Locale.ENGLISH) + " " + String.format("%02d", month.getYear() % 100));
            row.put("orders", (long) b[0]);
            row.put("grossSales", round(b[1]));
            row.put("deliveredRevenue", round(b[2]));
            rows.add(row);
        });
        return rows;
    }

    private static double sum(List<Order> orders) {
        return orders.stream().mapToDouble(o -> o.getTotalAmount() == null ? 0 : o.getTotalAmount()).sum();
    }

    private static double round(double value) {
        return Math.round(value * 100.0) / 100.0;
    }
}
