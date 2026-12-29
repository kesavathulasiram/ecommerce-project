package ecommerce_backend.service;

import ecommerce_backend.exception.ApiException;
import ecommerce_backend.model.ImageAsset;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import java.net.http.HttpClient;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.util.HexFormat;
import java.util.Map;
import java.util.TreeMap;

/**
 * Cloudinary image storage, called only from the server (signed requests). The API secret never leaves the backend.
 * Upload:  POST {api-base}/{cloud}/image/upload   (multipart: file, api_key, timestamp, folder, signature)
 * Delete:  POST {api-base}/{cloud}/image/destroy  (form: public_id, api_key, timestamp, signature)
 * Signature: SHA-1 of the sorted "name=value" pairs joined by "&" (file, cloud_name, resource_type, api_key excluded)
 * with the API secret appended, as described in Cloudinary's "Generating authentication signatures" page.
 */
@Service
public class CloudinaryService {

    private static final Logger log = LoggerFactory.getLogger(CloudinaryService.class);
    private static final ParameterizedTypeReference<Map<String, Object>> MAP = new ParameterizedTypeReference<>() {
    };

    private final String cloudName;
    private final String apiKey;
    private final String apiSecret;
    private final String folder;
    private final String apiBase;
    private final long maxFileBytes;
    private final RestClient client;

    public CloudinaryService(@Value("${app.cloudinary.cloud-name:}") String cloudName,
                             @Value("${app.cloudinary.api-key:}") String apiKey,
                             @Value("${app.cloudinary.api-secret:}") String apiSecret,
                             @Value("${app.cloudinary.folder:skp-shopping/products}") String folder,
                             @Value("${app.cloudinary.api-base:https://api.cloudinary.com/v1_1}") String apiBase,
                             @Value("${app.cloudinary.max-file-bytes:5242880}") long maxFileBytes) {
        this.cloudName = cloudName == null ? "" : cloudName.trim();
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.apiSecret = apiSecret == null ? "" : apiSecret.trim();
        String f = folder == null ? "" : folder.trim();
        while (f.startsWith("/")) {
            f = f.substring(1);
        }
        while (f.endsWith("/")) {
            f = f.substring(0, f.length() - 1);
        }
        this.folder = f.isEmpty() ? "skp-shopping/products" : f;
        this.apiBase = apiBase.endsWith("/") ? apiBase.substring(0, apiBase.length() - 1) : apiBase;
        this.maxFileBytes = maxFileBytes;

        HttpClient httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(8)).build();
        JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory(httpClient);
        factory.setReadTimeout(Duration.ofSeconds(45));
        this.client = RestClient.builder().requestFactory(factory).build();
    }

    public boolean isConfigured() {
        return !cloudName.isEmpty() && !apiKey.isEmpty() && !apiSecret.isEmpty();
    }

    public long maxFileBytes() {
        return maxFileBytes;
    }

    public String folder() {
        return folder;
    }

    // ------------------------------------------------------------------ signing (pure, unit tested)

    /** Cloudinary signature: SHA-1 hex of sorted "k=v" pairs joined with "&" followed directly by the API secret. */
    static String sign(Map<String, String> params, String secret) {
        StringBuilder toSign = new StringBuilder();
        for (Map.Entry<String, String> e : new TreeMap<>(params).entrySet()) {
            if (e.getValue() == null || e.getValue().isEmpty()) {
                continue;
            }
            if (toSign.length() > 0) {
                toSign.append('&');
            }
            toSign.append(e.getKey()).append('=').append(e.getValue());
        }
        toSign.append(secret);
        try {
            MessageDigest sha1 = MessageDigest.getInstance("SHA-1");
            return HexFormat.of().formatHex(sha1.digest(toSign.toString().getBytes(StandardCharsets.UTF_8)));
        } catch (java.security.NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    /**
     * True only for an asset that this shop uploaded: served from our own Cloudinary account and stored inside our folder.
     * Used so an admin request can never make the server delete or adopt somebody else's file.
     */
    boolean isOurAsset(ImageAsset a) {
        return isOurAsset(a, cloudName, folder);
    }

    static boolean isOurAsset(ImageAsset a, String cloud, String folder) {
        if (a == null || a.url() == null || a.publicId() == null || cloud == null || cloud.isEmpty()) {
            return false;
        }
        String id = a.publicId();
        return id.startsWith(folder + "/")
                && !id.contains("..")
                && a.url().startsWith("https://res.cloudinary.com/" + cloud + "/")
                && a.url().contains(id);
    }

    // ------------------------------------------------------------------ calls

    /** Validates the real bytes, uploads them to Cloudinary and returns the stored url + public id. */
    public ImageAsset upload(byte[] bytes) {
        String type = ImageValidator.validate(bytes, maxFileBytes);
        requireConfigured();

        String timestamp = String.valueOf(System.currentTimeMillis() / 1000);
        Map<String, String> signed = new TreeMap<>();
        signed.put("folder", folder);
        signed.put("timestamp", timestamp);
        final String filename = "image." + ImageValidator.extensionFor(type);

        MultiValueMap<String, Object> form = new LinkedMultiValueMap<>();
        form.add("file", new ByteArrayResource(bytes) {
            @Override
            public String getFilename() {
                return filename;
            }
        });
        form.add("api_key", apiKey);
        form.add("timestamp", timestamp);
        form.add("folder", folder);
        form.add("signature", sign(signed, apiSecret));

        Map<String, Object> response;
        try {
            response = client.post()
                    .uri(apiBase + "/" + cloudName + "/image/upload")
                    .contentType(MediaType.MULTIPART_FORM_DATA)
                    .body(form)
                    .retrieve()
                    .body(MAP);
        } catch (RestClientResponseException e) {
            log.warn("Cloudinary upload rejected with HTTP {}", e.getStatusCode().value());
            throw ApiException.unavailable("The image could not be stored. Check the Cloudinary settings and try again.");
        } catch (Exception e) {
            log.warn("Cloudinary upload failed: {}", e.getClass().getSimpleName());
            throw ApiException.unavailable("The image storage service is not reachable right now. Please try again.");
        }

        Object url = response == null ? null : response.get("secure_url");
        Object publicId = response == null ? null : response.get("public_id");
        if (!(url instanceof String u) || !(publicId instanceof String p) || u.isBlank() || p.isBlank()) {
            throw ApiException.unavailable("The image storage service returned an unexpected reply");
        }
        return new ImageAsset(u, p);
    }

    /** Deletes one stored image. Returns true when it is gone ("ok" or already "not found"). Never throws. */
    public boolean delete(String publicId) {
        if (!isConfigured() || publicId == null || publicId.isBlank()) {
            return false;
        }
        String timestamp = String.valueOf(System.currentTimeMillis() / 1000);
        Map<String, String> signed = new TreeMap<>();
        signed.put("public_id", publicId);
        signed.put("timestamp", timestamp);

        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("public_id", publicId);
        form.add("api_key", apiKey);
        form.add("timestamp", timestamp);
        form.add("signature", sign(signed, apiSecret));

        try {
            Map<String, Object> response = client.post()
                    .uri(apiBase + "/" + cloudName + "/image/destroy")
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                    .body(form)
                    .retrieve()
                    .body(MAP);
            Object result = response == null ? null : response.get("result");
            return "ok".equals(result) || "not found".equals(result);
        } catch (Exception e) {
            log.warn("Cloudinary delete failed: {}", e.getClass().getSimpleName());
            return false;
        }
    }

    private void requireConfigured() {
        if (!isConfigured()) {
            throw ApiException.unavailable(
                    "Image upload is not set up yet. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET on the server.");
        }
    }
}
