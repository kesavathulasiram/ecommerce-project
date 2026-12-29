package ecommerce_backend.repository;

import ecommerce_backend.model.ReturnRequest;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface ReturnRequestRepository extends MongoRepository<ReturnRequest, String> {
    List<ReturnRequest> findByUserId(String userId);

    List<ReturnRequest> findByOrderId(String orderId);
}
