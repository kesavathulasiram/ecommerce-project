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

    public Product addProduct(Product product) {
        return productRepository.save(product);
    }

    public List<Product> getAllProducts() {
        return productRepository.findAll();
    }
    public List<Product> searchProducts(String keyword) {

        return productRepository.findByNameContainingIgnoreCase(keyword);

    }
    public List<Product> getProductsByCategory(String category) {
        return productRepository.findByCategoryIgnoreCase(category);
    }
    public Product getProduct(Integer id) {
        return productRepository.findById(id).orElse(null);
    }
    public Product updateProduct(Integer id, Product product) {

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

    public void deleteProduct(Integer id) {

        // Delete related cart items
        cartRepository.deleteByProductId(id);

        // Delete product
        productRepository.deleteById(id);
    }
    public List<Object[]> getCategoryCount() {
        return productRepository.getCategoryCount();
    }

}