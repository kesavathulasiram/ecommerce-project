package ecommerce_backend.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Document(collection = "products")
public class Product {

    @Id
    private String id;

    private String name;

    private Double price;

    private String image;

    /** Gallery, first entry is the primary image (kept equal to {@link #image}). Null on legacy products. */
    private java.util.List<String> images;

    /** Images that were uploaded to Cloudinary (url + public id), in gallery order. Legacy URL-only images are not listed. */
    private java.util.List<ImageAsset> imageAssets;

    private String category;

    private String description;

    private Integer stock;

    /** Denormalised review summary (kept up to date by ReviewService). */
    private Double ratingAverage;

    private Integer ratingCount;

    public Product() {
    }

    public Product(String id, String name, Double price, String image, String category, String description, Integer stock) {
        this.id = id;
        this.name = name;
        this.price = price;
        this.image = image;
        this.category = category;
        this.description = description;
        this.stock = stock;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public Double getPrice() { return price; }
    public void setPrice(Double price) { this.price = price; }

    public String getImage() { return image; }
    public void setImage(String image) { this.image = image; }

    public java.util.List<String> getImages() { return images; }
    public void setImages(java.util.List<String> images) { this.images = images; }

    public java.util.List<ImageAsset> getImageAssets() { return imageAssets; }
    public void setImageAssets(java.util.List<ImageAsset> imageAssets) { this.imageAssets = imageAssets; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public Integer getStock() { return stock; }
    public void setStock(Integer stock) { this.stock = stock; }

    public Double getRatingAverage() { return ratingAverage; }
    public void setRatingAverage(Double ratingAverage) { this.ratingAverage = ratingAverage; }

    public Integer getRatingCount() { return ratingCount; }
    public void setRatingCount(Integer ratingCount) { this.ratingCount = ratingCount; }
}
