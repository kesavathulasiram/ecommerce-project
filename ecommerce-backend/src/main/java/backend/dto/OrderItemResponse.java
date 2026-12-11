package ecommerce_backend.dto;

public class OrderItemResponse {

    private String productName;
    private String image;
    private Double price;
    private int quantity;

    public OrderItemResponse() {
    }

    public OrderItemResponse(String productName, String image, Double price, int quantity) {
        this.productName = productName;
        this.image = image;
        this.price = price;
        this.quantity = quantity;
    }

    public String getProductName() {
        return productName;
    }

    public void setProductName(String productName) {
        this.productName = productName;
    }

    public String getImage() {
        return image;
    }

    public void setImage(String image) {
        this.image = image;
    }

    public Double getPrice() {
        return price;
    }

    public void setPrice(Double price) {
        this.price = price;
    }

    public int getQuantity() {
        return quantity;
    }

    public void setQuantity(int quantity) {
        this.quantity = quantity;
    }
}