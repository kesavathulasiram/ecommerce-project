package ecommerce_backend.service;

import ecommerce_backend.dto.PhoneVerifyRequest;
import ecommerce_backend.dto.RegisterRequest;
import ecommerce_backend.dto.UserResponse;
import ecommerce_backend.exception.ApiException;
import ecommerce_backend.model.User;
import ecommerce_backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;

/** Registration, email verification, password reset and mobile verification. */
@Service
public class AccountService {

    private static final Duration VERIFY_LIFETIME = Duration.ofHours(24);
    private static final Duration RESET_LIFETIME = Duration.ofMinutes(30);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final TokenService tokenService;
    private final EmailService emailService;
    private final Msg91Service msg91Service;
    private final RefreshTokenService refreshTokenService;
    private final RateLimiter rateLimiter;
    private final boolean emailRequired;
    private final boolean phoneRequired;

    public AccountService(UserRepository userRepository,
                          PasswordEncoder passwordEncoder,
                          TokenService tokenService,
                          EmailService emailService,
                          Msg91Service msg91Service,
                          RefreshTokenService refreshTokenService,
                          RateLimiter rateLimiter,
                          @Value("${app.verification.email-required:true}") boolean emailRequired,
                          @Value("${app.verification.phone-required:false}") boolean phoneRequired) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.tokenService = tokenService;
        this.emailService = emailService;
        this.msg91Service = msg91Service;
        this.refreshTokenService = refreshTokenService;
        this.rateLimiter = rateLimiter;
        this.emailRequired = emailRequired;
        this.phoneRequired = phoneRequired;
    }

    public boolean isPhoneRequired() {
        return phoneRequired;
    }

    /** Public registration. Role is always USER. The account is only active once the required checks pass. */
    public UserResponse register(RegisterRequest request, String ip) {
        rateLimiter.check("register:" + ip, 10, Duration.ofHours(1));

        String email = UserService.normalizeEmail(request.email());

        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw ApiException.conflict("An account with this email already exists");
        }

        // Fail before creating anything if a required verification cannot possibly work.
        if (emailRequired && !emailService.isConfigured()) {
            throw ApiException.unavailable("Registration is temporarily unavailable: the email service is not configured.");
        }

        String phone = null;
        boolean phoneVerified = false;
        boolean hasPhone = request.phone() != null && !request.phone().isBlank();

        if (phoneRequired && !hasPhone) {
            throw ApiException.badRequest("A verified mobile number is required to register");
        }

        if (hasPhone) {
            phone = Msg91Service.normalizeIndianMobile(request.phone());

            if (phone == null) {
                throw ApiException.badRequest("Enter a valid 10 digit Indian mobile number");
            }
            if (userRepository.existsByPhoneAndPhoneVerified(phone, true)) {
                throw ApiException.conflict("This mobile number is already registered");
            }

            boolean hasToken = request.otpToken() != null && !request.otpToken().isBlank();

            if (hasToken || phoneRequired) {
                msg91Service.verifyAccessToken(request.otpToken(), phone);
                phoneVerified = true;
            }
        }

        User user = new User();
        user.setName(request.name().trim());
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(request.password()));
        user.setRole("USER");
        user.setCreatedAt(Instant.now());
        user.setEmailVerified(!emailRequired);
        user.setPhone(phone);
        user.setPhoneVerified(phoneVerified);

        user = userRepository.save(user);

        if (emailRequired) {
            sendVerificationEmail(user); // if this fails the user can use "resend"
        }

        return UserResponse.from(user);
    }

    public boolean sendVerificationEmail(User user) {
        String raw = tokenService.issue(user.getId(), TokenService.EMAIL_VERIFY, VERIFY_LIFETIME);
        String url = emailService.link("/verify-email?token=" + raw);
        return emailService.send(user.getEmail(), "Verify your SKP Shopping email",
                EmailTemplates.verifyEmail(user.getName(), url));
    }

    public void verifyEmail(String token) {
        String userId = tokenService.consume(token, TokenService.EMAIL_VERIFY);

        User user = userRepository.findById(userId).orElseThrow(() -> ApiException.badRequest("This link is invalid or has expired"));

        if (!user.isEmailVerifiedOrLegacy()) {
            user.setEmailVerified(true);
            userRepository.save(user);
            emailService.sendAsync(user.getEmail(), "Welcome to SKP Shopping",
                    EmailTemplates.welcome(user.getName(), emailService.link("/products")));
        }
    }

    /** Always looks successful to the caller, so it cannot be used to find out which emails have accounts. */
    public void resendVerification(String rawEmail, String ip) {
        String email = UserService.normalizeEmail(rawEmail);
        rateLimiter.check("resend:" + ip, 10, Duration.ofHours(1));
        rateLimiter.check("resend-email:" + email, 3, Duration.ofHours(1));

        if (!emailService.isConfigured()) {
            throw ApiException.unavailable("The email service is not available right now. Please try again later.");
        }

        User user = userRepository.findFirstByEmailIgnoreCase(email);

        if (user != null && !user.isEmailVerifiedOrLegacy()) {
            sendVerificationEmail(user);
        }
    }

    public void forgotPassword(String rawEmail, String ip) {
        String email = UserService.normalizeEmail(rawEmail);
        rateLimiter.check("forgot:" + ip, 10, Duration.ofHours(1));
        rateLimiter.check("forgot-email:" + email, 3, Duration.ofHours(1));

        if (!emailService.isConfigured()) {
            throw ApiException.unavailable("Password reset email is not available right now. Please try again later.");
        }

        User user = userRepository.findFirstByEmailIgnoreCase(email);

        if (user == null) {
            return; // same response as for a real account
        }

        String raw = tokenService.issue(user.getId(), TokenService.PASSWORD_RESET, RESET_LIFETIME);
        String url = emailService.link("/reset-password?token=" + raw);
        emailService.send(user.getEmail(), "Reset your SKP Shopping password",
                EmailTemplates.passwordReset(user.getName(), url));
    }

    public void resetPassword(String token, String newPassword, String ip) {
        rateLimiter.check("reset:" + ip, 20, Duration.ofHours(1));

        String userId = tokenService.consume(token, TokenService.PASSWORD_RESET);

        User user = userRepository.findById(userId).orElseThrow(() -> ApiException.badRequest("This link is invalid or has expired"));

        user.setPassword(passwordEncoder.encode(newPassword));
        user.setEmailVerified(true); // receiving the reset email proves the address is theirs
        userRepository.save(user);

        refreshTokenService.revokeAll(userId); // log out every device
    }

    public UserResponse verifyPhone(String userId, PhoneVerifyRequest request) {
        rateLimiter.check("phone:" + userId, 10, Duration.ofHours(1));

        String phone = Msg91Service.normalizeIndianMobile(request.phone());

        if (phone == null) {
            throw ApiException.badRequest("Enter a valid 10 digit Indian mobile number");
        }

        User user = userRepository.findById(userId).orElseThrow(() -> ApiException.unauthorized("Account no longer exists"));

        if (userRepository.existsByPhoneAndPhoneVerified(phone, true) && !phone.equals(user.getPhone())) {
            throw ApiException.conflict("This mobile number is already registered");
        }

        msg91Service.verifyAccessToken(request.otpToken(), phone);

        user.setPhone(phone);
        user.setPhoneVerified(true);

        return UserResponse.from(userRepository.save(user));
    }
}
