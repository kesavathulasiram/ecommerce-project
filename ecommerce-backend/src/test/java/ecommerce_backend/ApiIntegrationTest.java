package ecommerce_backend;
import java.time.Instant;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Criteria;
import ecommerce_backend.security.JwtService;
import ecommerce_backend.model.User;

import com.mongodb.ConnectionString;
import com.mongodb.MongoClientSettings;
import com.mongodb.client.MongoClient;
import com.mongodb.client.MongoClients;
import org.bson.Document;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.Assumptions;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Order;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.junit.jupiter.api.TestMethodOrder;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.mongodb.core.MongoTemplate;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.HexFormat;
import java.util.concurrent.TimeUnit;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * End-to-end API tests: real HTTP calls against the running application and a REAL but SEPARATE MongoDB database
 * called "ecommerce_test". Set TEST_MONGODB_URI (a local MongoDB, or an Atlas cluster - the database name is forced
 * to ecommerce_test below, so ecommerce_db is never touched). If no MongoDB can be reached the whole class is SKIPPED.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
        "app.jwt.secret=test-only-signing-key-that-is-at-least-32-characters-long",
        "app.cookie.secure=false",
        "app.cookie.same-site=Lax",
        "app.admin.email=admin-it@example.com",
        "app.admin.password=AdminPass123",
        "app.admin.name=IT Admin",
        "app.verification.email-required=false",
        "app.cloudinary.cloud-name=",
        "app.cloudinary.api-key=",
        "app.cloudinary.api-secret=",
        "app.razorpay.key-id=",
        "app.razorpay.key-secret=",
        "app.razorpay.webhook-secret=test_webhook_secret",
        "spring.mail.username=",
        "spring.mongodb.uri=${TEST_MONGODB_URI:mongodb://localhost:27017/ecommerce_test}",
        "spring.mongodb.database=ecommerce_test"
})
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class ApiIntegrationTest {

    private static final String TEST_DB = "ecommerce_test";
    private static final String PASSWORD = "Passw0rdTest";

    @Value("${local.server.port}")
    private int port;

    @Autowired
    private MongoTemplate mongoTemplate;

    @Autowired
    private JwtService jwtService;

    private final HttpClient http = HttpClient.newHttpClient();

    private String userToken;
    private String otherToken;
    private String adminToken;
    private String productId;
    private String orderId;

    record Resp(int status, String body) {
    }

    @BeforeAll
    static void needMongo() {
        String uri = System.getenv().getOrDefault("TEST_MONGODB_URI", "mongodb://localhost:27017/ecommerce_test");
        boolean up;
        try (MongoClient client = MongoClients.create(MongoClientSettings.builder()
                .applyConnectionString(new ConnectionString(uri))
                .applyToClusterSettings(b -> b.serverSelectionTimeout(3, TimeUnit.SECONDS)).build())) {
            client.getDatabase("admin").runCommand(new Document("ping", 1));
            up = true;
        } catch (Exception e) {
            up = false;
        }
        Assumptions.assumeTrue(up, "No MongoDB reachable - set TEST_MONGODB_URI. Integration tests skipped.");
    }

    @AfterAll
    void dropTestDatabase() {
        if (TEST_DB.equals(mongoTemplate.getDb().getName())) {
            mongoTemplate.getDb().drop(); // only ever the throw-away test database
        }
    }

    // ------------------------------------------------------------------ helpers

    private static final byte[] TINY_PNG = java.util.Base64.getDecoder().decode(
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==");

    /** POST multipart/form-data with one file part named "file". */
    private Resp upload(String token, String filename, String contentType, byte[] data) throws Exception {
        String boundary = "----skp" + System.nanoTime();
        java.io.ByteArrayOutputStream out = new java.io.ByteArrayOutputStream();
        out.write(("--" + boundary + "\r\nContent-Disposition: form-data; name=\"file\"; filename=\"" + filename + "\"\r\nContent-Type: "
                + contentType + "\r\n\r\n").getBytes(java.nio.charset.StandardCharsets.UTF_8));
        out.write(data);
        out.write(("\r\n--" + boundary + "--\r\n").getBytes(java.nio.charset.StandardCharsets.UTF_8));
        HttpRequest.Builder builder = HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/api/admin/products/images"))
                .header("Content-Type", "multipart/form-data; boundary=" + boundary);
        if (token != null) {
            builder.header("Authorization", "Bearer " + token);
        }
        HttpResponse<String> response = http.send(builder.POST(HttpRequest.BodyPublishers.ofByteArray(out.toByteArray())).build(),
                HttpResponse.BodyHandlers.ofString());
        return new Resp(response.statusCode(), response.body());
    }

    private Resp call(String method, String path, String token, String json) throws Exception {
        HttpRequest.Builder builder = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
                .header("Content-Type", "application/json");
        if (token != null) {
            builder.header("Authorization", "Bearer " + token);
        }
        HttpRequest.BodyPublisher body = json == null ? HttpRequest.BodyPublishers.noBody() : HttpRequest.BodyPublishers.ofString(json);
        HttpResponse<String> response = http.send(builder.method(method, body).build(), HttpResponse.BodyHandlers.ofString());
        return new Resp(response.statusCode(), response.body());
    }

    private static String field(String json, String key) {
        Matcher m = Pattern.compile("\"" + key + "\"\\s*:\\s*\"([^\"]*)\"").matcher(json);
        return m.find() ? m.group(1) : null;
    }

    private static double number(String json, String key) {
        Matcher m = Pattern.compile("\"" + key + "\"\\s*:\\s*(-?[0-9.]+)").matcher(json);
        assertTrue(m.find(), "missing number " + key + " in " + json);
        return Double.parseDouble(m.group(1));
    }

    /** Passwords no longer sign anyone in, so the suite issues the same JWT the app issues after a Google or OTP sign-in. */
    private String sessionFor(String email) {
        User user = mongoTemplate.findOne(Query.query(Criteria.where("email").is(email)), User.class);
        assertNotNull(user, "test account missing: " + email);
        return jwtService.createAccessToken(user);
    }

    /** Creates a verified test account directly in the test database. */
    private void register(String name, String email) {
        User user = new User();
        user.setName(name);
        user.setEmail(email);
        user.setRole("USER");
        user.setCreatedAt(Instant.now());
        user.setEmailVerified(true);
        mongoTemplate.save(user);
    }

    private static final String ADDRESS = "{\"fullName\":\"Asha Rao\",\"phone\":\"9876543210\",\"house\":\"12-3\",\"street\":\"MG Road\","
            + "\"area\":\"Indiranagar\",\"city\":\"Bengaluru\",\"district\":\"Bengaluru Urban\",\"state\":\"Karnataka\",\"pincode\":\"560038\"}";

    // ------------------------------------------------------------------ tests

    @Test
    @Order(0)
    void runsOnlyAgainstTheTestDatabase() {
        assertEquals(TEST_DB, mongoTemplate.getDb().getName());
    }

    @Test
    @Order(1)
    void publicEndpointsWorkAndPrivateOnesNeedLogin() throws Exception {
        assertEquals(200, call("GET", "/api/health", null, null).status());
        assertEquals(200, call("GET", "/api/products", null, null).status());
        assertEquals(401, call("GET", "/api/orders/my", null, null).status());
        assertEquals(401, call("GET", "/api/addresses", null, null).status());
        assertEquals(401, call("GET", "/api/admin/inventory", null, null).status());
        assertEquals(401, call("GET", "/api/orders/my", "not-a-real-token", null).status());
    }

    @Test
    @Order(2)
    void registrationAndLogin() throws Exception {
        register("Test User", "user-it@example.com");
        register("Other User", "other-it@example.com");

        // Email and password sign-up and sign-in are removed: they must refuse and must not create accounts.
        assertEquals(410, call("POST", "/api/register", null,
                "{\"name\":\"Dup\",\"email\":\"new-it@example.com\",\"password\":\"" + PASSWORD + "\"}").status());
        assertEquals(410, call("POST", "/api/login", null,
                "{\"email\":\"user-it@example.com\",\"password\":\"" + PASSWORD + "\"}").status());
        assertEquals(410, call("POST", "/api/login/phone", null,
                "{\"phone\":\"9876543210\",\"password\":\"" + PASSWORD + "\"}").status());
        assertEquals(410, call("POST", "/api/auth/forgot-password", null,
                "{\"email\":\"user-it@example.com\"}").status());

        userToken = sessionFor("user-it@example.com");
        otherToken = sessionFor("other-it@example.com");
        adminToken = sessionFor("admin-it@example.com");
        assertNotNull(userToken);
        assertNotNull(adminToken);
    }

    @Test
    @Order(3)
    void customersCanNeverUseAdminApis() throws Exception {
        assertEquals(403, call("GET", "/api/admin/inventory", userToken, null).status());
        assertEquals(403, call("GET", "/api/admin/reports", userToken, null).status());
        assertEquals(403, call("GET", "/api/admin/customers", userToken, null).status());
        assertEquals(403, call("GET", "/api/admin/coupons", userToken, null).status());
        assertEquals(403, call("GET", "/api/admin/returns", userToken, null).status());
        assertEquals(403, call("GET", "/api/dashboard", userToken, null).status());
        assertEquals(403, call("GET", "/api/orders", userToken, null).status());
        assertEquals(403, call("PUT", "/api/orders/anything/status?status=SHIPPED", userToken, null).status());
        assertEquals(403, call("POST", "/api/products", userToken,
                "{\"name\":\"Hack\",\"price\":1,\"category\":\"x\",\"stock\":1}").status());
    }

    @Test
    @Order(4)
    void adminCreatesAProductAndCoupon() throws Exception {
        Resp product = call("POST", "/api/products", adminToken,
                "{\"name\":\"IT Headphones\",\"price\":1000,\"category\":\"Audio\",\"description\":\"test\",\"stock\":10}");
        assertEquals(200, product.status(), product.body());
        productId = field(product.body(), "id");
        assertNotNull(productId);

        Resp coupon = call("POST", "/api/admin/coupons", adminToken,
                "{\"code\":\"save10\",\"description\":\"10 percent off\",\"type\":\"PERCENT\",\"value\":10,\"minOrderAmount\":500,\"perUserLimit\":5,\"active\":true,\"publicOffer\":true}");
        assertEquals(201, coupon.status(), coupon.body());
        assertEquals("SAVE10", field(coupon.body(), "code"));
        assertEquals(409, call("POST", "/api/admin/coupons", adminToken,
                "{\"code\":\"SAVE10\",\"type\":\"FLAT\",\"value\":5}").status());
    }

    @Test
    @Order(5)
    void pricingAndCouponsAreCalculatedOnTheServer() throws Exception {
        assertEquals(200, call("POST", "/api/cart", userToken, "{\"productId\":\"" + productId + "\",\"quantity\":2}").status());

        Resp quote = call("POST", "/api/orders/quote", userToken, "{}");
        assertEquals(200, quote.status(), quote.body());
        assertEquals(2000.0, number(quote.body(), "subtotal"));
        assertEquals(2000.0, number(quote.body(), "total"));

        Resp withCoupon = call("POST", "/api/coupons/apply", userToken, "{\"code\":\"save10\"}");
        assertEquals(200, withCoupon.status(), withCoupon.body());
        assertEquals(200.0, number(withCoupon.body(), "discount"));
        assertEquals(1800.0, number(withCoupon.body(), "total"));

        assertEquals(400, call("POST", "/api/coupons/apply", userToken, "{\"code\":\"NOPE\"}").status());
    }

    @Test
    @Order(6)
    void addressValidationAndStorage() throws Exception {
        assertEquals(400, call("POST", "/api/addresses", userToken, ADDRESS.replace("560038", "012345")).status());
        assertEquals(400, call("POST", "/api/addresses", userToken, ADDRESS.replace("Karnataka", "Atlantis")).status());
        Resp ok = call("POST", "/api/addresses", userToken, ADDRESS);
        assertEquals(201, ok.status(), ok.body());
        assertEquals(200, call("GET", "/api/addresses", userToken, null).status());
        assertEquals("[]", call("GET", "/api/addresses", otherToken, null).body().replaceAll("\\s", ""), "addresses are private");
    }

    @Test
    @Order(7)
    void cashOnDeliveryOrderReservesStockAndIgnoresClientPrices() throws Exception {
        String body = "{\"shippingAddress\":" + ADDRESS + ",\"couponCode\":\"SAVE10\",\"paymentMethod\":\"COD\",\"totalAmount\":1}";
        Resp order = call("POST", "/api/orders", userToken, body);
        assertEquals(201, order.status(), order.body());
        orderId = field(order.body(), "orderId");
        assertEquals("PLACED", field(order.body(), "status"));
        assertEquals(1800.0, number(order.body(), "totalAmount"));

        Resp product = call("GET", "/api/products/" + productId, null, null);
        assertEquals(8.0, number(product.body(), "stock"));

        assertEquals("[]", call("GET", "/api/cart/my", userToken, null).body().replaceAll("\\s", ""), "cart is emptied");
    }

    @Test
    @Order(8)
    void orderPrivacy() throws Exception {
        assertEquals(404, call("GET", "/api/orders/detail/" + orderId, otherToken, null).status());
        assertEquals(404, call("PUT", "/api/orders/cancel/" + orderId, otherToken, null).status());
        assertEquals(200, call("GET", "/api/orders/detail/" + orderId, userToken, null).status());
        assertEquals(200, call("GET", "/api/orders/detail/" + orderId, adminToken, null).status());
    }

    @Test
    @Order(9)
    void onlinePaymentIsRefusedWithoutGatewayKeys() throws Exception {
        assertEquals(200, call("POST", "/api/cart", userToken, "{\"productId\":\"" + productId + "\",\"quantity\":1}").status());
        Resp r = call("POST", "/api/orders", userToken, "{\"shippingAddress\":" + ADDRESS + ",\"paymentMethod\":\"ONLINE\"}");
        assertEquals(503, r.status(), r.body());
    }

    @Test
    @Order(10)
    void forgedPaymentVerificationIsRejected() throws Exception {
        Resp r = call("POST", "/api/payments/razorpay/verify", userToken,
                "{\"orderId\":\"" + orderId + "\",\"razorpayOrderId\":\"order_x\",\"razorpayPaymentId\":\"pay_x\",\"razorpaySignature\":\"bad\"}");
        assertEquals(400, r.status(), r.body());
    }

    @Test
    @Order(11)
    void webhookNeedsAValidSignature() throws Exception {
        String payload = "{\"event\":\"ping.test\",\"payload\":{}}";
        assertEquals(400, call("POST", "/api/payments/razorpay/webhook", null, payload).status());

        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec("test_webhook_secret".getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        String signature = HexFormat.of().formatHex(mac.doFinal(payload.getBytes(StandardCharsets.UTF_8)));

        HttpRequest request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/api/payments/razorpay/webhook"))
                .header("Content-Type", "application/json")
                .header("X-Razorpay-Signature", signature)
                .header("X-Razorpay-Event-Id", "evt_it_1")
                .POST(HttpRequest.BodyPublishers.ofString(payload)).build();
        assertEquals(200, http.send(request, HttpResponse.BodyHandlers.ofString()).statusCode());
        // the same event delivered twice is accepted but not processed again
        HttpResponse<String> second = http.send(request, HttpResponse.BodyHandlers.ofString());
        assertEquals(200, second.statusCode());
        assertTrue(second.body().contains("DUPLICATE"), second.body());
    }

    @Test
    @Order(12)
    void cancellingRestoresStock() throws Exception {
        Resp cancel = call("PUT", "/api/orders/cancel/" + orderId, userToken, null);
        assertEquals(200, cancel.status(), cancel.body());
        assertEquals("CANCELLED", field(cancel.body(), "status"));
        assertEquals(10.0, number(call("GET", "/api/products/" + productId, null, null).body(), "stock"));
        assertEquals(409, call("PUT", "/api/orders/cancel/" + orderId, userToken, null).status(), "cannot cancel twice");
        assertEquals(409, call("POST", "/api/returns", userToken,
                "{\"orderId\":\"" + orderId + "\",\"type\":\"RETURN\",\"reason\":\"Damaged\"}").status(), "only delivered orders can be returned");
    }

    @Test
    @Order(13)
    void stockCanNeverGoNegative() throws Exception {
        assertEquals(400, call("PUT", "/api/admin/inventory/" + productId, adminToken, "{\"stock\":-5}").status());
        assertEquals(200, call("PUT", "/api/admin/inventory/" + productId, adminToken, "{\"stock\":1,\"reason\":\"test\"}").status());
        assertEquals(409, call("POST", "/api/cart", userToken, "{\"productId\":\"" + productId + "\",\"quantity\":5}").status());
    }

    @Test
    @Order(14)
    void passwordResetAndContact() throws Exception {
        // SMTP is not configured in tests, so the API must say so honestly instead of pretending to send mail
        assertEquals(503, call("POST", "/api/auth/forgot-password", null, "{\"email\":\"user-it@example.com\"}").status());
        assertEquals(400, call("POST", "/api/auth/reset-password", null, "{\"token\":\"bogus\",\"password\":\"NewPass123\"}").status());
        assertEquals(400, call("POST", "/api/auth/verify-email", null, "{\"token\":\"bogus\"}").status());
        assertEquals(201, call("POST", "/api/contact", null,
                "{\"name\":\"Visitor\",\"email\":\"visitor@example.com\",\"subject\":\"Hello\",\"message\":\"I have a question about delivery.\"}").status());
    }

    @Test
    @Order(15)
    void adminReportsComeFromTheDatabase() throws Exception {
        Resp report = call("GET", "/api/admin/reports", adminToken, null);
        assertEquals(200, report.status(), report.body());
        assertTrue(report.body().contains("\"summary\""));
        assertTrue(report.body().contains("\"monthly\""));
        assertEquals(200, call("GET", "/api/admin/customers", adminToken, null).status());
        assertEquals(200, call("GET", "/api/admin/inventory?alertsOnly=true", adminToken, null).status());
        assertEquals(200, call("GET", "/api/admin/support", adminToken, null).status());
        assertEquals(200, call("GET", "/api/dashboard", adminToken, null).status());
    }

    @Test
    @Order(16)
    void productGalleryIsStoredValidatedAndKeepsThePrimaryImage() throws Exception {
        String body = "{\"name\":\"Gallery Lamp\",\"price\":500,\"category\":\"Home\",\"stock\":3,"
                + "\"images\":[\"https://img.example.com/a.png\",\"https://img.example.com/b.png\",\"https://img.example.com/a.png\"]}";
        Resp created = call("POST", "/api/products", adminToken, body);
        assertEquals(200, created.status(), created.body());
        assertTrue(created.body().contains("https://img.example.com/b.png"), created.body());
        assertEquals("https://img.example.com/a.png", field(created.body(), "image"), "first image is the primary image");
        String id = field(created.body(), "id");

        Resp fetched = call("GET", "/api/products/" + id, null, null);
        assertEquals(200, fetched.status());
        assertTrue(fetched.body().contains("\"images\""));

        // legacy clients that only send "image" still get a one-image gallery
        Resp legacy = call("POST", "/api/products", adminToken,
                "{\"name\":\"Legacy\",\"price\":10,\"category\":\"Home\",\"stock\":1,\"image\":\"https://img.example.com/l.png\"}");
        assertEquals(200, legacy.status(), legacy.body());
        assertTrue(legacy.body().contains("\"images\":[\"https://img.example.com/l.png\"]"), legacy.body());

        // validation: not a web link, and too many images
        assertEquals(400, call("POST", "/api/products", adminToken,
                "{\"name\":\"Bad\",\"price\":10,\"category\":\"Home\",\"stock\":1,\"images\":[\"javascript:alert(1)\"]}").status());
        StringBuilder nine = new StringBuilder();
        for (int i = 0; i < 9; i++) {
            nine.append(i == 0 ? "" : ",").append("\"https://img.example.com/").append(i).append(".png\"");
        }
        assertEquals(400, call("POST", "/api/products", adminToken,
                "{\"name\":\"Many\",\"price\":10,\"category\":\"Home\",\"stock\":1,\"images\":[" + nine + "]}").status());

        // only admins manage images
        assertEquals(403, call("PUT", "/api/products/" + id, userToken, body).status());
    }

    @Test
    @Order(17)
    void homePageOffersComeFromActivePublicCoupons() throws Exception {
        Resp offers = call("GET", "/api/coupons/public", null, null);
        assertEquals(200, offers.status(), offers.body());
        assertTrue(offers.body().contains("SAVE10"), offers.body());
        assertFalse(offers.body().contains("usedCount"), "internal fields are not exposed");
    }

    @Test
    @Order(18)
    void adminAccountsCannotPlaceOrders() throws Exception {
        Resp cart = call("POST", "/api/cart", adminToken, "{\"productId\":\"" + productId + "\",\"quantity\":1}");
        assertEquals(403, cart.status(), cart.body());
        assertEquals("ADMIN_CANNOT_ORDER", field(cart.body(), "code"));

        assertEquals(403, call("POST", "/api/orders/quote", adminToken, "{}").status());

        Resp order = call("POST", "/api/orders", adminToken, "{\"shippingAddress\":" + ADDRESS + ",\"paymentMethod\":\"COD\"}");
        assertEquals(403, order.status(), order.body());
        assertEquals("ADMIN_CANNOT_ORDER", field(order.body(), "code"));
    }

    @Test
    @Order(19)
    void imageUploadIsAdminOnlyValidatedAndNeedsCloudinaryKeys() throws Exception {
        // who may call it
        assertEquals(401, upload(null, "a.png", "image/png", TINY_PNG).status());
        assertEquals(403, upload(userToken, "a.png", "image/png", TINY_PNG).status());
        assertEquals(403, call("GET", "/api/admin/products/images/config", userToken, null).status());

        // the page learns that uploads are not set up (no keys in the test environment) and the rules it must apply
        Resp config = call("GET", "/api/admin/products/images/config", adminToken, null);
        assertEquals(200, config.status(), config.body());
        assertTrue(config.body().contains("\"enabled\":false"), config.body());
        assertTrue(config.body().contains("image/webp"), config.body());

        // validation uses the real bytes, whatever name and type the client claims
        Resp fake = upload(adminToken, "evil.png", "image/png", "<html>not an image at all</html>".getBytes(java.nio.charset.StandardCharsets.UTF_8));
        assertEquals(400, fake.status(), fake.body());
        assertEquals(400, upload(adminToken, "a.png", "image/png", new byte[0]).status());
        assertEquals(400, upload(adminToken, "big.png", "image/png", new byte[5 * 1024 * 1024 + 1]).status(), "over 5 MB");

        // a valid image is refused with a clear 503 while Cloudinary is not configured (nothing is sent anywhere)
        Resp valid = upload(adminToken, "a.png", "image/png", TINY_PNG);
        assertEquals(503, valid.status(), valid.body());
        assertTrue(valid.body().contains("not set up"), valid.body());
    }

    @Test
    @Order(20)
    void imageDeletionOnlyTouchesTheShopsOwnUnusedImages() throws Exception {
        assertEquals(401, call("DELETE", "/api/admin/products/images?publicId=skp-shopping/products/x", null, null).status());
        assertEquals(403, call("DELETE", "/api/admin/products/images?publicId=skp-shopping/products/x", userToken, null).status());
        // outside the shop's folder or path tricks: refused before anything is called
        assertEquals(400, call("DELETE", "/api/admin/products/images?publicId=someone-else/pic", adminToken, null).status());
        assertEquals(400, call("DELETE", "/api/admin/products/images?publicId=skp-shopping/products/../secret", adminToken, null).status());
        // inside the folder but storage not configured
        assertEquals(503, call("DELETE", "/api/admin/products/images?publicId=skp-shopping/products/abc123", adminToken, null).status());
    }

    @Test
    @Order(21)
    void productSaveIgnoresUntrustedUploadedImageClaimsButKeepsTheUrls() throws Exception {
        String body = "{\"name\":\"Claim Lamp\",\"price\":500,\"category\":\"Home\",\"stock\":3,"
                + "\"images\":[\"https://res.cloudinary.com/other-cloud/image/upload/v1/skp-shopping/products/x.jpg\"],"
                + "\"uploadedImages\":[{\"url\":\"https://res.cloudinary.com/other-cloud/image/upload/v1/skp-shopping/products/x.jpg\","
                + "\"publicId\":\"skp-shopping/products/x\"}]}";
        Resp created = call("POST", "/api/products", adminToken, body);
        assertEquals(200, created.status(), created.body());
        assertTrue(created.body().contains("other-cloud"), "the URL is kept like any manually entered image");
        assertTrue(created.body().contains("\"imageAssets\":[]"), "but it is not recorded as an uploaded asset: " + created.body());
        String id = field(created.body(), "id");

        // existing CRUD still works with the new fields absent
        Resp updated = call("PUT", "/api/products/" + id, adminToken,
                "{\"name\":\"Claim Lamp 2\",\"price\":600,\"category\":\"Home\",\"stock\":3,\"image\":\"https://img.example.com/z.png\"}");
        assertEquals(200, updated.status(), updated.body());
        assertEquals("https://img.example.com/z.png", field(updated.body(), "image"));
        assertEquals(200, call("DELETE", "/api/products/" + id, adminToken, null).status());
    }
}
