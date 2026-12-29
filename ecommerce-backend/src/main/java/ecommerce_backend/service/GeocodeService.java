package ecommerce_backend.service;

import ecommerce_backend.exception.ApiException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Turns the coordinates the browser sent (only after the customer clicked "Use my current location")
 * into an address using OpenStreetMap Nominatim. Coordinates are never stored or logged.
 * Nominatim's usage policy: identify the app with a User-Agent, max 1 request/second, show attribution.
 */
@Service
public class GeocodeService {

    private static final Logger log = LoggerFactory.getLogger(GeocodeService.class);

    private final String baseUrl;
    private final String userAgent;
    private final RestClient client;

    public GeocodeService(@Value("${app.geocode.base-url}") String baseUrl,
                          @Value("${app.geocode.user-agent}") String userAgent) {
        this.baseUrl = baseUrl.endsWith("/") ? baseUrl.substring(0, baseUrl.length() - 1) : baseUrl;
        this.userAgent = userAgent;

        HttpClient httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(6)).build();
        JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory(httpClient);
        factory.setReadTimeout(Duration.ofSeconds(8));
        this.client = RestClient.builder().requestFactory(factory).build();
    }

    @SuppressWarnings("unchecked")
    public Map<String, String> reverse(double lat, double lon) {
        if (lat < -90 || lat > 90 || lon < -180 || lon > 180 || Double.isNaN(lat) || Double.isNaN(lon)) {
            throw ApiException.badRequest("Invalid location");
        }

        Map<String, Object> body;

        try {
            body = client.get()
                    .uri(baseUrl + "/reverse?format=jsonv2&addressdetails=1&zoom=18&accept-language=en&lat={lat}&lon={lon}", lat, lon)
                    .header("User-Agent", userAgent)
                    .retrieve()
                    .body(new ParameterizedTypeReference<Map<String, Object>>() {
                    });
        } catch (Exception e) {
            log.warn("Reverse geocoding failed: {}", e.getClass().getSimpleName());
            throw ApiException.unavailable("We could not look up your address right now. Please enter it manually.");
        }

        if (body == null || !(body.get("address") instanceof Map<?, ?> raw)) {
            throw ApiException.notFound("No address was found for your location. Please enter it manually.");
        }

        Map<String, Object> a = (Map<String, Object>) raw;

        Map<String, String> result = new LinkedHashMap<>();
        result.put("house", str(a.get("house_number")));
        result.put("building", first(a, "building", "house_name", "amenity", "shop"));
        result.put("street", first(a, "road", "pedestrian", "residential", "footway"));
        result.put("area", first(a, "suburb", "neighbourhood", "quarter", "village", "hamlet"));
        result.put("city", first(a, "city", "town", "municipality", "village"));
        result.put("district", first(a, "state_district", "county", "district"));
        result.put("state", str(a.get("state")));
        result.put("pincode", str(a.get("postcode")).replaceAll("\\s", ""));
        result.put("country", str(a.get("country")));
        result.put("source", "OpenStreetMap Nominatim");
        return result;
    }

    private static String first(Map<String, Object> a, String... keys) {
        for (String key : keys) {
            String value = str(a.get(key));
            if (!value.isEmpty()) {
                return value;
            }
        }
        return "";
    }

    private static String str(Object value) {
        return value == null ? "" : String.valueOf(value).trim();
    }
}
