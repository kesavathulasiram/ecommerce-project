package ecommerce_backend.service;

import ecommerce_backend.exception.ApiException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Server side of the MSG91 OTP Widget.
 * The browser shows the widget, MSG91 sends and checks the SMS OTP and gives the browser an access token.
 * This service then asks MSG91 to confirm that token using the secret AuthKey (which never leaves the server).
 * OTP expiry, retry limits and resend cooldown are enforced by MSG91 (configure them in the widget settings);
 * this service adds single-use tokens and rate limits.
 */
@Service
public class Msg91Service {

    private static final Logger log = LoggerFactory.getLogger(Msg91Service.class);
    public static final String SCRIPT_URL = "https://verify.msg91.com/otp-provider.js";

    private final String authKey;
    private final String widgetId;
    private final String tokenAuth;
    private final String verifyUrl;
    private final TokenService tokenService;
    private final RestClient client;

    public Msg91Service(@Value("${app.msg91.authkey:}") String authKey,
                        @Value("${app.msg91.widget-id:}") String widgetId,
                        @Value("${app.msg91.token-auth:}") String tokenAuth,
                        @Value("${app.msg91.verify-url}") String verifyUrl,
                        TokenService tokenService) {
        this.authKey = authKey == null ? "" : authKey.trim();
        this.widgetId = widgetId == null ? "" : widgetId.trim();
        this.tokenAuth = tokenAuth == null ? "" : tokenAuth.trim();
        this.verifyUrl = verifyUrl;
        this.tokenService = tokenService;

        HttpClient httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(8)).build();
        JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory(httpClient);
        factory.setReadTimeout(Duration.ofSeconds(10));
        this.client = RestClient.builder().requestFactory(factory).build();
    }

    public boolean isConfigured() {
        return !authKey.isEmpty() && !widgetId.isEmpty() && !tokenAuth.isEmpty();
    }

    /** Only the PUBLIC widget values. The AuthKey is never returned. */
    public Map<String, Object> publicConfig(boolean required) {
        Map<String, Object> config = new LinkedHashMap<>();
        config.put("enabled", isConfigured());
        config.put("required", required);
        if (isConfigured()) {
            config.put("widgetId", widgetId);
            config.put("tokenAuth", tokenAuth);
            config.put("scriptUrl", SCRIPT_URL);
        }
        return config;
    }

    /** Accepts 9876543210, +91 98765 43210, 919876543210 or 09876543210 and returns the 10 digits. Null if invalid. */
    public static String normalizeIndianMobile(String raw) {
        if (raw == null) {
            return null;
        }

        String digits = raw.replaceAll("[\\s\\-()]", "");

        if (digits.startsWith("+")) {
            digits = digits.substring(1);
        }
        if (digits.length() == 12 && digits.startsWith("91")) {
            digits = digits.substring(2);
        } else if (digits.length() == 11 && digits.startsWith("0")) {
            digits = digits.substring(1);
        }

        return digits.matches("^[6-9][0-9]{9}$") ? digits : null;
    }

    /** Throws unless MSG91 confirms the access token, and the token has not been used before. */
    public void verifyAccessToken(String accessToken, String phone10) {
        if (!isConfigured()) {
            throw ApiException.unavailable("Mobile verification is not configured on the server yet");
        }
        if (accessToken == null || accessToken.isBlank()) {
            throw ApiException.badRequest("Mobile verification is required");
        }

        Map<String, Object> response;

        try {
            // Official "Verify Access Token" API: POST /api/v5/widget/verifyAccessToken, JSON body {"access-token": "<JWT>"}.
            // The AuthKey is sent as the "authkey" header (MSG91 answers 401 without credentials) and, as MSG91's own
            // client libraries do, also in the body. It never leaves the server.
            response = client.post()
                    .uri(verifyUrl)
                    .contentType(MediaType.APPLICATION_JSON)
                    .header("authkey", authKey)
                    .body(Map.of("authkey", authKey, "access-token", accessToken))
                    .retrieve()
                    .body(new ParameterizedTypeReference<Map<String, Object>>() {
                    });
        } catch (Exception e) {
            log.warn("MSG91 token verification request failed: {}", e.getClass().getSimpleName());
            throw ApiException.badRequest("Could not verify the OTP. Please request a new OTP and try again.");
        }

        if (!isVerifiedFor(response, phone10)) {
            throw ApiException.badRequest("The OTP could not be verified, has expired, or belongs to a different number");
        }

        // One OTP verification can be used for exactly one registration / phone change.
        if (!tokenService.markUsedOnce(accessToken, TokenService.OTP_USED, Duration.ofDays(2))) {
            throw ApiException.badRequest("This OTP verification was already used. Please verify again.");
        }
    }

    /**
     * Pure decision on MSG91's reply. Per MSG91's documentation a call succeeded only if type == "success"; a reply with
     * type "error" or code "201" is a failure even with HTTP 200. The "message" field holds the identifier (mobile number)
     * that the token proves, so it must equal the number being registered. Anything else fails closed.
     */
    static boolean isVerifiedFor(Map<String, Object> response, String phone10) {
        if (response == null || phone10 == null) {
            return false;
        }
        if (!"success".equalsIgnoreCase(String.valueOf(response.get("type")))) {
            return false;
        }
        if ("201".equals(String.valueOf(response.get("code")))) {
            return false;
        }
        Object identifier = response.get("message");
        if (identifier == null) {
            return false;
        }
        String verified = normalizeIndianMobile(String.valueOf(identifier));
        return verified != null && verified.equals(phone10);
    }
}
