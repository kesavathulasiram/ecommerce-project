package ecommerce_backend.controller;

import ecommerce_backend.dto.ReviewRequest;
import ecommerce_backend.dto.ReviewResponse;
import ecommerce_backend.security.SecurityUtils;
import ecommerce_backend.service.ReviewService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/products/{productId}/reviews")
public class ReviewController {

    private final ReviewService reviewService;

    public ReviewController(ReviewService reviewService) {
        this.reviewService = reviewService;
    }

    // Public
    @GetMapping
    public List<ReviewResponse> list(@PathVariable String productId) {
        return reviewService.list(productId, SecurityUtils.currentUserIdOrNull());
    }

    // Logged-in users (posting again edits your existing review)
    @PostMapping
    public ReviewResponse save(@PathVariable String productId, @Valid @RequestBody ReviewRequest request) {
        return reviewService.save(productId, SecurityUtils.currentUserId(), request);
    }

    // Author or admin
    @DeleteMapping("/{reviewId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable String productId, @PathVariable String reviewId) {
        reviewService.delete(productId, reviewId, SecurityUtils.currentUserId(), SecurityUtils.isAdmin());
    }
}
