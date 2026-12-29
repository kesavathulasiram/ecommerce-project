package ecommerce_backend.controller;

import ecommerce_backend.dto.ImageUploadResponse;
import ecommerce_backend.dto.MessageResponse;
import ecommerce_backend.exception.ApiException;
import ecommerce_backend.model.ImageAsset;
import ecommerce_backend.repository.ProductRepository;
import ecommerce_backend.security.SecurityUtils;
import ecommerce_backend.service.CloudinaryService;
import ecommerce_backend.service.ImageValidator;
import ecommerce_backend.service.RateLimiter;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.Duration;
import java.util.List;
import java.util.Map;

/** Admin-only product image upload and deletion. The browser never talks to Cloudinary and never sees its secret. */
@RestController
@RequestMapping("/api/admin/products/images")
public class ImageController {

    private final CloudinaryService cloudinary;
    private final ProductRepository productRepository;
    private final RateLimiter rateLimiter;

    public ImageController(CloudinaryService cloudinary, ProductRepository productRepository, RateLimiter rateLimiter) {
        this.cloudinary = cloudinary;
        this.productRepository = productRepository;
        this.rateLimiter = rateLimiter;
    }

    /** Lets the admin page know whether uploads are available and the rules it should apply before sending. */
    @GetMapping("/config")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> config() {
        return Map.of(
                "enabled", cloudinary.isConfigured(),
                "maxFileBytes", cloudinary.maxFileBytes(),
                "allowedTypes", List.of("image/jpeg", "image/png", "image/webp"));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ImageUploadResponse upload(@RequestParam("file") MultipartFile file) throws IOException {
        rateLimiter.check("image-upload:" + SecurityUtils.currentUserId(), 60, Duration.ofMinutes(10));
        if (file == null || file.isEmpty()) {
            throw ApiException.badRequest("Choose an image to upload");
        }
        if (file.getSize() > cloudinary.maxFileBytes()) {
            throw ApiException.badRequest("The image is too large. The limit is " + (cloudinary.maxFileBytes() / (1024 * 1024)) + " MB");
        }
        byte[] bytes = file.getBytes();
        ImageValidator.validate(bytes, cloudinary.maxFileBytes());
        ImageAsset asset = cloudinary.upload(bytes);
        return new ImageUploadResponse(asset.url(), asset.publicId());
    }

    /** Removes an image that was uploaded but never saved on a product. Images that belong to a product are refused. */
    @DeleteMapping
    @PreAuthorize("hasRole('ADMIN')")
    public MessageResponse delete(@RequestParam("publicId") String publicId) {
        if (publicId == null || !publicId.startsWith(cloudinary.folder() + "/") || publicId.contains("..")) {
            throw ApiException.badRequest("That image does not belong to this shop");
        }
        if (productRepository.existsByImageAssetsPublicId(publicId)) {
            throw new ApiException(org.springframework.http.HttpStatus.CONFLICT,
                    "That image is in use by a product. Remove it from the product and save instead.");
        }
        if (!cloudinary.isConfigured()) {
            throw ApiException.unavailable("Image storage is not set up");
        }
        if (!cloudinary.delete(publicId)) {
            throw ApiException.unavailable("The image could not be deleted right now. Please try again.");
        }
        return new MessageResponse("Image deleted");
    }
}
