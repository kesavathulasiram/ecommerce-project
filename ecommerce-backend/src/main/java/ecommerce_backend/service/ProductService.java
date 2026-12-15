package ecommerce_backend.service;

import ecommerce_backend.dto.PageResponse;
import ecommerce_backend.dto.ProductRequest;
import ecommerce_backend.exception.ApiException;
import ecommerce_backend.model.Product;
import ecommerce_backend.repository.CartRepository;
import ecommerce_backend.repository.ProductRepository;
import ecommerce_backend.repository.ReviewRepository;
import ecommerce_backend.repository.WishlistRepository;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;

@Service
public class ProductService {

    private static final int MAX_PAGE_SIZE = 48;
    private static final int MAX_KEYWORD_LENGTH = 100;

    private final ProductRepository productRepository;
    private final CartRepository cartRepository;
    private final WishlistRepository wishlistRepository;
    private final ReviewRepository reviewRepository;
    private final MongoTemplate mongoTemplate;

    public ProductService(ProductRepository productRepository,
                          CartRepository cartRepository,
                          WishlistRepository wishlistRepository,
                          ReviewRepository reviewRepository,
                          MongoTemplate mongoTemplate) {
        this.productRepository = productRepository;
        this.cartRepository = cartRepository;
        this.wishlistRepository = wishlistRepository;
        this.reviewRepository = reviewRepository;
        this.mongoTemplate = mongoTemplate;
    }

    // Add Product (admin)
    public Product addProduct(ProductRequest request) {
        Product product = new Product();
        apply(product, request);
        product.setRatingAverage(0.0);
        product.setRatingCount(0);
        return productRepository.save(product);
    }

    // Get All Products
    public List<Product> getAllProducts() {
        return productRepository.findAll();
    }

    // Search Products
    public List<Product> searchProducts(String keyword) {
        return productRepository.findByNameContainingIgnoreCase(limit(keyword));
    }

    // Get Products By Category
    public List<Product> getProductsByCategory(String category) {
        return productRepository.findByCategoryIgnoreCase(limit(category));
    }

    // Get Single Product
    public Product getProduct(String id) {
        return productRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Product not found"));
    }

    // Update Product (admin)
    public Product updateProduct(String id, ProductRequest request) {
        Product product = getProduct(id);
        apply(product, request);
        return productRepository.save(product);
    }

    // Delete Product (admin) - also cleans up everything that points to it
    public void deleteProduct(String id) {
        getProduct(id);

        cartRepository.deleteByProductId(id);
        wishlistRepository.deleteByProductId(id);
        reviewRepository.deleteByProductId(id);

        productRepository.deleteById(id);
    }

    /** Search + filter + sort + pagination in a single database query. */
    public PageResponse<Product> browse(String keyword, String category, Double minPrice, Double maxPrice,
                                        boolean inStock, String sort, int page, int size) {

        int safeSize = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
        int safePage = Math.max(page, 0);

        List<Criteria> filters = new ArrayList<>();

        if (keyword != null && !keyword.isBlank()) {
            // Pattern.quote makes the user's text literal, so it can never act as a regex / injection
            Pattern pattern = Pattern.compile(Pattern.quote(limit(keyword).trim()), Pattern.CASE_INSENSITIVE);
            filters.add(new Criteria().orOperator(
                    Criteria.where("name").regex(pattern),
                    Criteria.where("description").regex(pattern)));
        }

        if (category != null && !category.isBlank()) {
            Pattern pattern = Pattern.compile("^" + Pattern.quote(limit(category).trim()) + "$", Pattern.CASE_INSENSITIVE);
            filters.add(Criteria.where("category").regex(pattern));
        }

        if (minPrice != null || maxPrice != null) {
            Criteria price = Criteria.where("price");
            if (minPrice != null) {
                price = price.gte(minPrice);
            }
            if (maxPrice != null) {
                price = price.lte(maxPrice);
            }
            filters.add(price);
        }

        if (inStock) {
            // stock == null means "not tracked", which we treat as available
            filters.add(new Criteria().orOperator(
                    Criteria.where("stock").gt(0),
                    Criteria.where("stock").is(null)));
        }

        Query query = new Query();
        if (!filters.isEmpty()) {
            query.addCriteria(new Criteria().andOperator(filters.toArray(new Criteria[0])));
        }

        long total = mongoTemplate.count(query, Product.class);

        query.with(sortFor(sort)).skip((long) safePage * safeSize).limit(safeSize);

        List<Product> items = mongoTemplate.find(query, Product.class);

        int totalPages = (int) Math.ceil(total / (double) safeSize);

        return new PageResponse<>(items, safePage, safeSize, total, totalPages);
    }

    public List<String> getCategories() {
        return mongoTemplate.findDistinct(new Query(), "category", Product.class, String.class)
                .stream()
                .filter(c -> c != null && !c.isBlank())
                .sorted(String.CASE_INSENSITIVE_ORDER)
                .toList();
    }

    private Sort sortFor(String sort) {
        if (sort == null) {
            return Sort.by(Sort.Direction.ASC, "id");
        }

        return switch (sort) {
            case "low" -> Sort.by(Sort.Direction.ASC, "price").and(Sort.by("id"));
            case "high" -> Sort.by(Sort.Direction.DESC, "price").and(Sort.by("id"));
            case "name" -> Sort.by(Sort.Direction.ASC, "name").and(Sort.by("id"));
            case "rating" -> Sort.by(Sort.Direction.DESC, "ratingAverage", "ratingCount").and(Sort.by("id"));
            case "newest" -> Sort.by(Sort.Direction.DESC, "id");
            default -> Sort.by(Sort.Direction.ASC, "id");
        };
    }

    private void apply(Product product, ProductRequest request) {
        product.setName(request.name().trim());
        product.setPrice(request.price());
        product.setImage(request.image() == null ? "" : request.image().trim());
        product.setCategory(request.category().trim());
        product.setDescription(request.description() == null ? "" : request.description().trim());
        product.setStock(request.stock());
    }

    private String limit(String value) {
        if (value == null) {
            return "";
        }
        return value.length() > MAX_KEYWORD_LENGTH ? value.substring(0, MAX_KEYWORD_LENGTH) : value;
    }
}
