package ecommerce_backend.service;

import ecommerce_backend.model.Product;
import ecommerce_backend.repository.CartRepository;
import ecommerce_backend.repository.ProductRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class ProductService {

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private CartRepository cartRepository;

    // Add Product
    public Product addProduct(Product product) {
        return productRepository.save(product);
    }

    // Get All Products
    public List<Product> getAllProducts() {
        return productRepository.findAll();
    }

    // Search Products
    public List<Product> searchProducts(String keyword) {
        return productRepository.findByNameContainingIgnoreCase(keyword);
    }

    // Get Products By Category
    public List<Product> getProductsByCategory(String category) {
        return productRepository.findByCategoryIgnoreCase(category);
    }

    // Get Single Product
    public Product getProduct(String id) {
        return productRepository.findById(id).orElse(null);
    }

    // Update Product
    public Product updateProduct(String id, Product product) {

        Product existingProduct = productRepository
                .findById(id)
                .orElse(null);

        if (existingProduct != null) {

            existingProduct.setName(product.getName());
            existingProduct.setPrice(product.getPrice());
            existingProduct.setImage(product.getImage());
            existingProduct.setCategory(product.getCategory());
            existingProduct.setDescription(product.getDescription());
            existingProduct.setStock(product.getStock());

            return productRepository.save(existingProduct);
        }

        return null;
    }

    // Delete Product
    public void deleteProduct(String id) {

        // Delete related cart items
        cartRepository.deleteByProductId(id);

        // Delete product
        productRepository.deleteById(id);
    }

}