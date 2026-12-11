package ecommerce_backend.controller;

import ecommerce_backend.model.Cart;
import ecommerce_backend.service.CartService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import ecommerce_backend.dto.CartResponse;

import java.util.List;

@RestController
@RequestMapping("/api/cart")
@CrossOrigin(origins = "http://localhost:5173")
public class CartController {

    @Autowired
    private CartService cartService;

    // Add to Cart
    @PostMapping
    public Cart addToCart(@RequestBody Cart cart) {
        return cartService.addToCart(cart);
    }

    // Get Cart Items
    @GetMapping("/{userId}")
    public List<CartResponse> getCartItems(@PathVariable Long userId) {
        return cartService.getCartItems(userId);
    }

    // Remove Cart Item
    @DeleteMapping("/{id}")
    public void removeCartItem(@PathVariable Long id) {
        cartService.removeCartItem(id);
    }
    @PutMapping("/{id}")
    public Cart updateQuantity(
            @PathVariable Long id,
            @RequestParam int quantity
    ) {

        return cartService.updateQuantity(id, quantity);

    }
}