package ecommerce_backend.service;

import ecommerce_backend.dto.CartRequest;
import ecommerce_backend.dto.CartResponse;
import ecommerce_backend.exception.ApiException;
import ecommerce_backend.model.Cart;
import ecommerce_backend.model.Product;
import ecommerce_backend.repository.CartRepository;
import ecommerce_backend.repository.ProductRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class CartService {

    private static final int MAX_QUANTITY = 99;

    private final CartRepository cartRepository;
    private final ProductRepository productRepository;

    public CartService(CartRepository cartRepository, ProductRepository productRepository) {
        this.cartRepository = cartRepository;
        this.productRepository = productRepository;
    }

    // Add Product to Cart (the user always comes from the JWT)
    public Cart addToCart(String userId, CartRequest request) {

        Product product = productRepository.findById(request.productId())
                .orElseThrow(() -> ApiException.notFound("Product not found"));

        int toAdd = request.quantity() == null ? 1 : request.quantity();

        Cart existing = cartRepository.findByUserIdAndProductId(userId, product.getId());

        int newQuantity = (existing == null ? 0 : existing.getQuantity()) + toAdd;

        checkQuantity(product, newQuantity);

        if (existing != null) {
            existing.setQuantity(newQuantity);
            return cartRepository.save(existing);
        }

        Cart cart = new Cart();
        cart.setUserId(userId);
        cart.setProductId(product.getId());
        cart.setQuantity(newQuantity);

        return cartRepository.save(cart);
    }

    // Get Cart Items
    public List<CartResponse> getCartItems(String userId) {

        List<Cart> carts = cartRepository.findByUserId(userId);

        // One query for all products instead of one query per cart row
        Map<String, Product> products = productRepository
                .findAllById(carts.stream().map(Cart::getProductId).toList())
                .stream()
                .collect(Collectors.toMap(Product::getId, Function.identity()));

        return carts.stream()
                .filter(cart -> products.containsKey(cart.getProductId()))
                .map(cart -> {
                    Product product = products.get(cart.getProductId());
                    return new CartResponse(
                            cart.getId(),
                            product.getId(),
                            product.getName(),
                            product.getPrice(),
                            product.getImage(),
                            cart.getQuantity(),
                            product.getStock()
                    );
                })
                .toList();
    }

    // Remove Cart Item (only your own)
    public void removeCartItem(String userId, String id) {
        Cart cart = findOwned(userId, id);
        cartRepository.delete(cart);
    }

    // Update Quantity (only your own)
    public Cart updateQuantity(String userId, String id, int quantity) {

        Cart cart = findOwned(userId, id);

        Product product = productRepository.findById(cart.getProductId())
                .orElseThrow(() -> ApiException.notFound("Product is no longer available"));

        checkQuantity(product, quantity);

        cart.setQuantity(quantity);
        return cartRepository.save(cart);
    }

    private Cart findOwned(String userId, String id) {
        Cart cart = cartRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Cart item not found"));

        // 404 (not 403) so other people's cart ids cannot be probed
        if (!userId.equals(cart.getUserId())) {
            throw ApiException.notFound("Cart item not found");
        }

        return cart;
    }

    private void checkQuantity(Product product, int quantity) {
        if (quantity < 1 || quantity > MAX_QUANTITY) {
            throw ApiException.badRequest("Quantity must be between 1 and " + MAX_QUANTITY);
        }

        Integer stock = product.getStock();

        if (stock != null) {
            if (stock <= 0) {
                throw ApiException.conflict(product.getName() + " is out of stock");
            }
            if (quantity > stock) {
                throw ApiException.conflict("Only " + stock + " of " + product.getName() + " available");
            }
        }
    }
}
