package ecommerce_backend.controller;

import ecommerce_backend.model.Product;
import ecommerce_backend.service.ProductService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/products")
@CrossOrigin(origins ={ "http://localhost:5173",
        "https://ecommerce-frontend-mmki.onrender.com" })
public class ProductController {

    @Autowired
    private ProductService productService;

    // Add Product
    @PostMapping
    public Product addProduct(@RequestBody Product product) {
        return productService.addProduct(product);
    }

    // Get All Products
    @GetMapping
    public List<Product> getAllProducts() {
        return productService.getAllProducts();
    }

    // Search Products
    @GetMapping("/search")
    public List<Product> searchProducts(
            @RequestParam String keyword
    ) {
        return productService.searchProducts(keyword);
    }

    // Get Products By Category
    @GetMapping("/category")
    public List<Product> getProductsByCategory(
            @RequestParam String category
    ) {
        return productService.getProductsByCategory(category);
    }

    // Get Single Product
    @GetMapping("/{id}")
    public Product getProduct(
            @PathVariable String id
    ) {
        return productService.getProduct(id);
    }

    // Update Product
    @PutMapping("/{id}")
    public Product updateProduct(
            @PathVariable String id,
            @RequestBody Product product
    ) {
        return productService.updateProduct(id, product);
    }

    // Delete Product
    @DeleteMapping("/{id}")
    public void deleteProduct(
            @PathVariable String id
    ) {
        productService.deleteProduct(id);
    }
}