package ecommerce_backend.service;

import ecommerce_backend.dto.AuthResponse;
import ecommerce_backend.dto.UserResponse;
import ecommerce_backend.exception.ApiException;
import ecommerce_backend.model.User;
import ecommerce_backend.repository.UserRepository;
import ecommerce_backend.security.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

    /** An access token plus the raw refresh token that the controller puts into an HttpOnly cookie. */
    public record AuthResult(AuthResponse response, String refreshToken) {
    }

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final RefreshTokenService refreshTokenService;
    private final LoginAttemptService loginAttemptService;

    /** Used to spend the same time on unknown emails, so response time does not reveal which emails exist. */
    private final String dummyHash;

    public AuthService(UserRepository userRepository,
                       PasswordEncoder passwordEncoder,
                       JwtService jwtService,
                       RefreshTokenService refreshTokenService,
                       LoginAttemptService loginAttemptService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.refreshTokenService = refreshTokenService;
        this.loginAttemptService = loginAttemptService;
        this.dummyHash = passwordEncoder.encode("not-a-real-password");
    }

    public AuthResult login(String rawEmail, String password) {
        String email = UserService.normalizeEmail(rawEmail);

        if (loginAttemptService.isBlocked(email)) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS,
                    "Too many failed attempts. Please try again in 15 minutes.");
        }

        User user = userRepository.findFirstByEmailIgnoreCase(email);

        boolean valid;

        if (user != null) {
            // Google and mobile-OTP accounts may have no password: those can never match here
            valid = user.getPassword() != null && passwordEncoder.matches(password, user.getPassword());
        } else {
            passwordEncoder.matches(password, dummyHash); // burn the same time as a real check
            valid = false;
        }

        if (!valid) {
            loginAttemptService.recordFailure(email);
            throw ApiException.unauthorized("Invalid email or password");
        }

        // Checked only after the password is right, so this never reveals whether an email is registered.
        if (!user.isVerifiedAccount()) {
            throw new ApiException(HttpStatus.FORBIDDEN,
                    "Please verify your email address or mobile number first. Check your inbox for the verification link.",
                    "EMAIL_NOT_VERIFIED");
        }

        loginAttemptService.reset(email);

        return issueSession(user);
    }

    /** Signs in with a verified mobile number. Same rules as email login: attempt limits, password check, email verified. */
    public AuthResult loginWithPhone(String rawPhone, String password) {
        String phone = Msg91Service.normalizeIndianMobile(rawPhone);

        if (phone == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Enter a valid 10-digit mobile number");
        }

        String key = "phone:" + phone;

        if (loginAttemptService.isBlocked(key)) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS,
                    "Too many failed attempts. Please try again in 15 minutes.");
        }

        // Only numbers that were verified with an OTP can be used to sign in.
        User user = userRepository.findFirstByPhoneAndPhoneVerified(phone, Boolean.TRUE);

        boolean valid;

        if (user != null) {
            valid = user.getPassword() != null && passwordEncoder.matches(password, user.getPassword());
        } else {
            passwordEncoder.matches(password, dummyHash); // burn the same time as a real check
            valid = false;
        }

        if (!valid) {
            loginAttemptService.recordFailure(key);
            throw ApiException.unauthorized("Invalid mobile number or password");
        }

        loginAttemptService.reset(key);

        return issueSession(user);
    }

    /** Starts a normal session for a user whose identity was proven by Google or a mobile OTP. */
    public AuthResult sessionFor(User user) {
        return issueSession(user);
    }

    /** Exchanges a valid refresh token for a new access token (and rotates the refresh token). */
    public AuthResult refresh(String rawRefreshToken) {
        String userId = refreshTokenService.consume(rawRefreshToken);

        User user = userRepository.findById(userId)
                .orElseThrow(() -> ApiException.unauthorized("Session expired. Please log in again."));

        return issueSession(user);
    }

    public void logout(String rawRefreshToken) {
        refreshTokenService.revoke(rawRefreshToken);
    }

    public UserResponse me(String userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> ApiException.unauthorized("Account no longer exists"));
        return UserResponse.from(user);
    }

    private AuthResult issueSession(User user) {
        String accessToken = jwtService.createAccessToken(user);
        String refreshToken = refreshTokenService.issue(user.getId());

        AuthResponse response = new AuthResponse(
                accessToken, "Bearer", jwtService.getAccessSeconds(), UserResponse.from(user));

        return new AuthResult(response, refreshToken);
    }
}
