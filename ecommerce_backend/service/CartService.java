package ecommerce_backend.service;

import ecommerce_backend.dto.CartResponse;
import ecommerce_backend.model.Cart;
import ecommerce_backend.model.Product;
import ecommerce_backend.repository.CartRepository;
import ecommerce_backend.repository.ProductRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class CartService {

    @Autowired
    private CartRepository cartRepository;

    @Autowired
    private ProductRepository productRepository;

    // Add Product to Cart
    public Cart addToCart(Cart cart) {

        Cart existingCart = cartRepository.findByUserIdAndProductId(
                cart.getUserId(),
                cart.getProductId()
        );

        if (existingCart != null) {

            existingCart.setQuantity(
                    existingCart.getQuantity() + 1
            );

            return cartRepository.save(existingCart);
        }

        return cartRepository.save(cart);
    }

    // Get Cart Items
    public List<CartResponse> getCartItems(String userId) {

        List<Cart> carts = cartRepository.findByUserId(userId);

        return carts.stream()
                .map(cart -> {

                    Product product = productRepository
                            .findById(cart.getProductId())
                            .orElse(null);

                    if (product == null) {
                        return null;
                    }

                    return new CartResponse(
                            cart.getId(),
                            product.getId(),
                            product.getName(),
                            product.getPrice(),
                            product.getImage(),
                            cart.getQuantity()
                    );
                })
                .filter(response -> response != null)
                .collect(Collectors.toList());
    }

    // Remove Cart Item
    public void removeCartItem(String id) {

        cartRepository.deleteById(id);
    }

    // Update Quantity
    public Cart updateQuantity(String id, int quantity) {

        Cart cart = cartRepository
                .findById(id)
                .orElse(null);

        if (cart != null) {

            cart.setQuantity(quantity);

            return cartRepository.save(cart);
        }

        return null;
    }
}