package ecommerce_backend.service;

import ecommerce_backend.exception.ApiException;
import ecommerce_backend.model.Product;
import ecommerce_backend.model.Wishlist;
import ecommerce_backend.repository.ProductRepository;
import ecommerce_backend.repository.WishlistRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class WishlistService {

    private final WishlistRepository wishlistRepository;
    private final ProductRepository productRepository;

    public WishlistService(WishlistRepository wishlistRepository, ProductRepository productRepository) {
        this.wishlistRepository = wishlistRepository;
        this.productRepository = productRepository;
    }

    public List<String> getProductIds(String userId) {
        return wishlistRepository.findByUserId(userId).stream().map(Wishlist::getProductId).toList();
    }

    public List<Product> getProducts(String userId) {
        return productRepository.findAllById(getProductIds(userId));
    }

    /** Idempotent: adding the same product twice is not an error. */
    public void add(String userId, String productId) {
        if (!productRepository.existsById(productId)) {
            throw ApiException.notFound("Product not found");
        }

        if (wishlistRepository.findByUserIdAndProductId(userId, productId) == null) {
            wishlistRepository.save(new Wishlist(userId, productId));
        }
    }

    public void remove(String userId, String productId) {
        wishlistRepository.deleteByUserIdAndProductId(userId, productId);
    }
}
