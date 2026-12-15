package ecommerce_backend.config;

import ecommerce_backend.model.User;
import ecommerce_backend.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.Instant;

/**
 * The ONLY way an ADMIN account comes into existence. It is controlled by server environment
 * variables, so nobody can obtain the role through registration or any API request.
 *
 *  - ADMIN_EMAIL only                    -> promotes the existing account with that email
 *  - ADMIN_EMAIL + ADMIN_PASSWORD (8+)   -> creates the account if it does not exist yet
 */
@Component
public class AdminBootstrap implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminBootstrap.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final String adminEmail;
    private final String adminPassword;
    private final String adminName;

    public AdminBootstrap(UserRepository userRepository,
                          PasswordEncoder passwordEncoder,
                          @Value("${app.admin.email:}") String adminEmail,
                          @Value("${app.admin.password:}") String adminPassword,
                          @Value("${app.admin.name:Administrator}") String adminName) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.adminEmail = adminEmail == null ? "" : adminEmail.trim().toLowerCase();
        this.adminPassword = adminPassword == null ? "" : adminPassword;
        this.adminName = adminName;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (adminEmail.isEmpty()) {
            return;
        }

        User existing = userRepository.findFirstByEmailIgnoreCase(adminEmail);

        if (existing != null) {
            if (!"ADMIN".equals(existing.getRole())) {
                existing.setRole("ADMIN");
                userRepository.save(existing);
                log.info("Existing account {} was promoted to ADMIN", adminEmail);
            }
            return;
        }

        if (adminPassword.length() < 8) {
            log.warn("ADMIN_EMAIL is set but no account exists and ADMIN_PASSWORD is missing or shorter than 8 characters. "
                    + "No admin was created.");
            return;
        }

        User admin = new User();
        admin.setName(adminName);
        admin.setEmail(adminEmail);
        admin.setPassword(passwordEncoder.encode(adminPassword));
        admin.setRole("ADMIN");
        admin.setCreatedAt(Instant.now());
        userRepository.save(admin);

        log.info("Admin account {} was created", adminEmail);
    }
}
