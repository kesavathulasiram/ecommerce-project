package ecommerce_backend.controller;

import ecommerce_backend.dto.CartRequest;
import ecommerce_backend.dto.CartResponse;
import ecommerce_backend.model.Cart;
import ecommerce_backend.security.SecurityUtils;
import ecommerce_backend.service.CartService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/cart")
public class CartController {

    private final CartService cartService;

    public CartController(CartService cartService) {
        this.cartService = cartService;
    }

    // Add to Cart
    @PostMapping
    public Cart addToCart(@Valid @RequestBody CartRequest request) {
        if (SecurityUtils.isAdmin()) {
            throw ecommerce_backend.exception.ApiException.adminCannotOrder();
        }
        return cartService.addToCart(SecurityUtils.currentUserId(), request);
    }

    // Get my cart
    @GetMapping("/my")
    public List<CartResponse> getMyCart() {
        return cartService.getCartItems(SecurityUtils.currentUserId());
    }

    // Legacy path: still works, but only for your own id
    @GetMapping("/{userId}")
    public List<CartResponse> getCartItems(@PathVariable String userId) {
        SecurityUtils.requireSelf(userId);
        return cartService.getCartItems(userId);
    }

    // Remove Cart Item
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeCartItem(@PathVariable String id) {
        cartService.removeCartItem(SecurityUtils.currentUserId(), id);
    }

    // Update Quantity
    @PutMapping("/{id}")
    public Cart updateQuantity(@PathVariable String id, @RequestParam int quantity) {
        return cartService.updateQuantity(SecurityUtils.currentUserId(), id, quantity);
    }
}
