package ecommerce_backend.repository;

import ecommerce_backend.model.Product;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import org.springframework.data.jpa.repository.Query;

public interface ProductRepository extends JpaRepository<Product, Integer> {

    List<Product> findByCategoryIgnoreCase(String category);

    List<Product> findByNameContainingIgnoreCase(String keyword);

    @Query("""
SELECT p.category, COUNT(p)
FROM Product p
GROUP BY p.category
""")
    List<Object[]> getCategoryCount();}