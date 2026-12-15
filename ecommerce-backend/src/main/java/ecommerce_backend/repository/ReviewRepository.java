package ecommerce_backend.repository;

import ecommerce_backend.model.Review;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface ReviewRepository extends MongoRepository<Review, String> {

    List<Review> findByProductId(String productId);

    Review findByProductIdAndUserId(String productId, String userId);

    void deleteByProductId(String productId);

}
