package ecommerce_backend.service;

import ecommerce_backend.dto.PageResponse;
import ecommerce_backend.dto.ProductRequest;
import ecommerce_backend.exception.ApiException;
import ecommerce_backend.model.ImageAsset;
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
    private final CloudinaryService cloudinary;

    public ProductService(ProductRepository productRepository,
                          CartRepository cartRepository,
                          WishlistRepository wishlistRepository,
                          ReviewRepository reviewRepository,
                          MongoTemplate mongoTemplate,
                          CloudinaryService cloudinary) {
        this.productRepository = productRepository;
        this.cartRepository = cartRepository;
        this.wishlistRepository = wishlistRepository;
        this.reviewRepository = reviewRepository;
        this.mongoTemplate = mongoTemplate;
        this.cloudinary = cloudinary;
    }

    // Add Product (admin)
    public Product addProduct(ProductRequest request) {
        Product product = new Product();
        List<ImageAsset> removed = apply(product, request);
        product.setRatingAverage(0.0);
        product.setRatingCount(0);
        Product saved = productRepository.save(product);
        deleteFromCloud(removed);
        return saved;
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
        List<ImageAsset> removed = apply(product, request);
        Product saved = productRepository.save(product);
        deleteFromCloud(removed); // only after the product is saved, so a failed save never loses images
        return saved;
    }

    // Delete Product (admin) - also cleans up everything that points to it
    public void deleteProduct(String id) {
        Product existing = getProduct(id);

        cartRepository.deleteByProductId(id);
        wishlistRepository.deleteByProductId(id);
        reviewRepository.deleteByProductId(id);

        productRepository.deleteById(id);
        deleteFromCloud(existing.getImageAssets());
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

    /** Applies the request to the product and returns the uploaded images that are no longer used (to delete from Cloudinary). */
    private List<ImageAsset> apply(Product product, ProductRequest request) {
        product.setName(request.name().trim());
        product.setPrice(request.price());
        List<String> gallery = normalizeGallery(request.image(), request.images());
        product.setImages(gallery);
        product.setImage(gallery.isEmpty() ? "" : gallery.get(0));

        List<ImageAsset> existing = product.getImageAssets() == null ? List.of() : product.getImageAssets();
        java.util.Set<String> existingIds = new java.util.HashSet<>();
        existing.forEach(a -> existingIds.add(a.publicId()));
        List<ImageAsset> claimed = request.uploadedImages() == null ? List.of()
                : request.uploadedImages().stream()
                        .map(u -> new ImageAsset(u.url().trim(), u.publicId().trim())).toList();
        List<ImageAsset> kept = keepAssets(gallery, claimed, existing,
                a -> cloudinary.isOurAsset(a)
                        && (existingIds.contains(a.publicId()) || !productRepository.existsByImageAssetsPublicId(a.publicId())));
        product.setImageAssets(kept);

        product.setCategory(request.category().trim());
        product.setDescription(request.description() == null ? "" : request.description().trim());
        product.setStock(request.stock());
        return removedAssets(existing, kept);
    }

    /** Best effort: a Cloudinary hiccup must never make a product save or delete fail. */
    private void deleteFromCloud(List<ImageAsset> assets) {
        if (assets == null) {
            return;
        }
        for (ImageAsset a : assets) {
            cloudinary.delete(a.publicId());
        }
    }

    private String limit(String value) {
        if (value == null) {
            return "";
        }
        return value.length() > MAX_KEYWORD_LENGTH ? value.substring(0, MAX_KEYWORD_LENGTH) : value;
    }

    public static final int MAX_IMAGES = 8;

    /**
     * Builds the gallery. When the client sends a list it is the gallery (trimmed, blanks and duplicates removed, at most
     * {@value #MAX_IMAGES}); otherwise the single legacy "image" field becomes a one-image gallery.
     */
    static java.util.List<String> normalizeGallery(String single, java.util.List<String> list) {
        java.util.LinkedHashSet<String> out = new java.util.LinkedHashSet<>();
        if (list != null) {
            for (String url : list) {
                if (url != null && !url.isBlank()) {
                    out.add(url.trim());
                }
            }
        } else if (single != null && !single.isBlank()) {
            out.add(single.trim());
        }
        return out.stream().limit(MAX_IMAGES).toList();
    }

    /**
     * Which uploaded images stay on the product: those still shown in the gallery, matched by URL, either already stored on the
     * product or claimed by the request and accepted by {@code trusted}. The result follows the gallery order.
     */
    static List<ImageAsset> keepAssets(List<String> gallery, List<ImageAsset> claimed, List<ImageAsset> existing,
                                       java.util.function.Predicate<ImageAsset> trusted) {
        java.util.Map<String, ImageAsset> byUrl = new java.util.LinkedHashMap<>();
        if (existing != null) {
            for (ImageAsset a : existing) {
                byUrl.put(a.url(), a);
            }
        }
        if (claimed != null) {
            for (ImageAsset a : claimed) {
                if (a != null && a.url() != null && a.publicId() != null && trusted.test(a)) {
                    byUrl.put(a.url(), a);
                }
            }
        }
        List<ImageAsset> out = new ArrayList<>();
        java.util.Set<String> seenIds = new java.util.HashSet<>();
        for (String url : gallery) {
            ImageAsset a = byUrl.get(url);
            if (a != null && seenIds.add(a.publicId())) {
                out.add(a);
            }
        }
        return out;
    }

    /** Uploaded images that were on the product before and are not kept any more (compared by public id). */
    static List<ImageAsset> removedAssets(List<ImageAsset> existing, List<ImageAsset> kept) {
        java.util.Set<String> keptIds = new java.util.HashSet<>();
        for (ImageAsset a : kept) {
            keptIds.add(a.publicId());
        }
        List<ImageAsset> removed = new ArrayList<>();
        if (existing != null) {
            for (ImageAsset a : existing) {
                if (!keptIds.contains(a.publicId())) {
                    removed.add(a);
                }
            }
        }
        return removed;
    }
}
