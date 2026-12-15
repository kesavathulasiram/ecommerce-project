package ecommerce_backend.service;

import ecommerce_backend.dto.ReviewRequest;
import ecommerce_backend.dto.ReviewResponse;
import ecommerce_backend.exception.ApiException;
import ecommerce_backend.model.Product;
import ecommerce_backend.model.Review;
import ecommerce_backend.model.User;
import ecommerce_backend.repository.ProductRepository;
import ecommerce_backend.repository.ReviewRepository;
import ecommerce_backend.repository.UserRepository;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Comparator;
import java.util.List;

@Service
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final MongoTemplate mongoTemplate;

    public ReviewService(ReviewRepository reviewRepository,
                         ProductRepository productRepository,
                         UserRepository userRepository,
                         MongoTemplate mongoTemplate) {
        this.reviewRepository = reviewRepository;
        this.productRepository = productRepository;
        this.userRepository = userRepository;
        this.mongoTemplate = mongoTemplate;
    }

    /** Public. currentUserId may be null (anonymous visitor) - it only decides the "mine" flag. */
    public List<ReviewResponse> list(String productId, String currentUserId) {
        return reviewRepository.findByProductId(productId).stream()
                .sorted(Comparator.comparing(Review::getCreatedAt, Comparator.nullsFirst(Comparator.<Instant>naturalOrder())).reversed())
                .map(review -> toResponse(review, currentUserId))
                .toList();
    }

    /** One review per user per product: posting again updates the existing review. */
    public ReviewResponse save(String productId, String userId, ReviewRequest request) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> ApiException.notFound("Product not found"));

        User user = userRepository.findById(userId)
                .orElseThrow(() -> ApiException.unauthorized("Account no longer exists"));

        Review review = reviewRepository.findByProductIdAndUserId(product.getId(), userId);

        if (review == null) {
            review = new Review();
            review.setProductId(product.getId());
            review.setUserId(userId);
        }

        String comment = request.comment() == null ? "" : request.comment().replaceAll("[\\p{Cntrl}&&[^\\n]]", "").trim();

        review.setUserName(user.getName());
        review.setRating(request.rating());
        review.setComment(comment.isEmpty() ? null : comment);
        review.setCreatedAt(Instant.now());

        Review saved = reviewRepository.save(review);

        recalculate(product.getId());

        return toResponse(saved, userId);
    }

    public void delete(String productId, String reviewId, String userId, boolean admin) {
        Review review = reviewRepository.findById(reviewId)
                .orElseThrow(() -> ApiException.notFound("Review not found"));

        if (!review.getProductId().equals(productId)) {
            throw ApiException.notFound("Review not found");
        }

        if (!admin && !userId.equals(review.getUserId())) {
            throw ApiException.forbidden("You can only delete your own review");
        }

        reviewRepository.delete(review);
        recalculate(productId);
    }

    private void recalculate(String productId) {
        List<Review> reviews = reviewRepository.findByProductId(productId);

        double average = reviews.isEmpty()
                ? 0.0
                : Math.round(reviews.stream().mapToInt(Review::getRating).average().orElse(0) * 10.0) / 10.0;

        mongoTemplate.updateFirst(
                new Query(Criteria.where("id").is(productId)),
                new Update().set("ratingAverage", average).set("ratingCount", reviews.size()),
                Product.class);
    }

    private ReviewResponse toResponse(Review review, String currentUserId) {
        return new ReviewResponse(
                review.getId(),
                review.getProductId(),
                review.getUserName(),
                review.getRating(),
                review.getComment(),
                review.getCreatedAt() == null ? null : review.getCreatedAt().toString(),
                currentUserId != null && currentUserId.equals(review.getUserId())
        );
    }
}
