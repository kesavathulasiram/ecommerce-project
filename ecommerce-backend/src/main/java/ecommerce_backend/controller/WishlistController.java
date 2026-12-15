package ecommerce_backend.controller;

import ecommerce_backend.model.Product;
import ecommerce_backend.security.SecurityUtils;
import ecommerce_backend.service.WishlistService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/wishlist")
public class WishlistController {

    private final WishlistService wishlistService;

    public WishlistController(WishlistService wishlistService) {
        this.wishlistService = wishlistService;
    }

    /** Full product details of everything on my wishlist. */
    @GetMapping
    public List<Product> getWishlist() {
        return wishlistService.getProducts(SecurityUtils.currentUserId());
    }

    /** Only the product ids - lets product cards show a filled heart cheaply. */
    @GetMapping("/ids")
    public List<String> getIds() {
        return wishlistService.getProductIds(SecurityUtils.currentUserId());
    }

    @PostMapping("/{productId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void add(@PathVariable String productId) {
        wishlistService.add(SecurityUtils.currentUserId(), productId);
    }

    @DeleteMapping("/{productId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(@PathVariable String productId) {
        wishlistService.remove(SecurityUtils.currentUserId(), productId);
    }
}
