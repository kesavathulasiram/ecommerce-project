package ecommerce_backend;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

/**
 * Starts the whole Spring context. The properties below are set here on purpose so that running the
 * tests never needs your real secrets and can NEVER touch your real MongoDB Atlas data: they point at
 * a throw-away database name on a local address and use a dummy signing key.
 */
@SpringBootTest(properties = {
		"app.jwt.secret=test-only-signing-key-that-is-at-least-32-characters-long",
		"app.cookie.secure=false",
		"app.cookie.same-site=Lax",
		"app.admin.email=",
		"spring.mongodb.uri=mongodb://localhost:27017/ecommerce_test",
		"spring.mongodb.database=ecommerce_test"
})
class EcommerceBackendApplicationTests {

	@Test
	void contextLoads() {
	}

}
