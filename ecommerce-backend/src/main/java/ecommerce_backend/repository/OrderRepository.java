package ecommerce_backend.repository;

import ecommerce_backend.model.Order;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface OrderRepository extends MongoRepository<Order, String> {

    List<Order> findByUserId(String userId);

    List<Order> findByStatus(String status);

    long countByStatus(String status);

    Order findByRazorpayOrderId(String razorpayOrderId);

    Order findFirstByRazorpayPaymentId(String razorpayPaymentId);

    List<Order> findByStatusAndCreatedAtBefore(String status, java.time.Instant before);

    long countByUserIdAndCouponCodeAndStatusNot(String userId, String couponCode, String status);

}
