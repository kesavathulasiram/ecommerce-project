package ecommerce_backend.service;

import ecommerce_backend.dto.UserResponse;
import ecommerce_backend.exception.ApiException;
import ecommerce_backend.model.User;
import ecommerce_backend.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.Instant;

/**
 * Sign-in and sign-up with Google or a mobile OTP. Either one verified method completes registration; both
 * together are allowed too. Every check happens here on the server, and a duplicate account is never created.
 */
@Service
public class SocialAuthService {

    /** What the account settings page needs to show. */
    public record VerificationStatus(String email, boolean emailVerified, String phone, boolean phoneVerified, boolean googleLinked) {
    }

    private final UserRepository userRepository;
    private final GoogleTokenVerifier googleVerifier;
    private final Msg91Service msg91Service;
    private final AuthService authService;
    private final AccountService accountService;
    private final PasswordEncoder passwordEncoder;

    public SocialAuthService(UserRepository userRepository,
                             GoogleTokenVerifier googleVerifier,
                             Msg91Service msg91Service,
                             AuthService authService,
                             AccountService accountService,
                             PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.googleVerifier = googleVerifier;
        this.msg91Service = msg91Service;
        this.authService = authService;
        this.accountService = accountService;
        this.passwordEncoder = passwordEncoder;
    }

    /**
     * Google Sign-In. Signs in a known Google account, links Google to an existing account whose email is already
     * verified, or creates a new verified account. An optional mobile number and OTP are verified too.
     */
    public AuthService.AuthResult signInWithGoogle(String credential, String rawPhone, String otpToken) {
        GoogleTokenVerifier.Identity google = googleVerifier.verify(credential);

        String phone = null;
        boolean wantsPhone = rawPhone != null && !rawPhone.isBlank();
        if (wantsPhone) {
            phone = requirePhone(rawPhone);
            if (otpToken == null || otpToken.isBlank()) {
                throw ApiException.badRequest("Verify your mobile number with the OTP first");
            }
        }

        User user = userRepository.findFirstByGoogleSub(google.subject());

        if (user == null) {
            User sameEmail = userRepository.findFirstByEmailIgnoreCase(google.email());

            if (sameEmail != null) {
                // Email and password sign-in no longer exist, so an unverified email has no usable credential, and
                // Google proves the address. An account whose mobile number was verified by OTP belongs to that
                // phone's owner, so Google must not take it over.
                if (!sameEmail.isEmailVerifiedOrLegacy() && Boolean.TRUE.equals(sameEmail.getPhoneVerified())) {
                    throw ApiException.conflict("An account already uses this email and a verified mobile number. "
                            + "Sign in with that mobile number, then link Google from Account settings.");
                }
                if (sameEmail.getGoogleSub() != null) {
                    throw ApiException.conflict("This email is linked to a different Google account");
                }
                // Google confirms the address, so the account is verified and linked.
                sameEmail.setEmailVerified(true);
                sameEmail.setGoogleSub(google.subject());
                user = sameEmail;
            } else {
                user = newGoogleUser(google);
            }
        }

        if (wantsPhone) {
            ensurePhoneFree(phone, user);
            msg91Service.verifyAccessToken(otpToken, phone); // rejects an incorrect, expired or reused OTP
            user.setPhone(phone);
            user.setPhoneVerified(true);
        }

        return authService.sessionFor(userRepository.save(user));
    }

    /** Mobile-number sign-in with a one-time code. Only a verified number of an existing account can use it. */
    public AuthService.AuthResult signInWithPhoneOtp(String rawPhone, String otpToken) {
        String phone = requirePhone(rawPhone);

        User user = userRepository.findFirstByPhoneAndPhoneVerified(phone, Boolean.TRUE);
        if (user == null) {
            throw ApiException.notFound("No account uses this mobile number yet. Create an account to continue.");
        }

        msg91Service.verifyAccessToken(otpToken, phone); // rejects an incorrect, expired or reused OTP
        return authService.sessionFor(user);
    }

    /**
     * Registration with a mobile OTP. The OTP is checked only after the duplicate checks, so a rejected request does
     * not use up the code. The email and password are optional; an email is verified later by its link.
     */
    public AuthService.AuthResult registerWithMobile(String rawName, String rawPhone, String otpToken,
                                                     String password, String rawEmail) {
        String phone = requirePhone(rawPhone);

        if (userRepository.findFirstByPhone(phone) != null) {
            throw ApiException.conflict("An account already uses this mobile number. Sign in instead.");
        }

        String email = null;
        if (rawEmail != null && !rawEmail.isBlank()) {
            email = UserService.normalizeEmail(rawEmail);
            if (userRepository.existsByEmailIgnoreCase(email)) {
                throw ApiException.conflict("An account with this email already exists. Sign in instead.");
            }
        }

        String passwordHash = null;
        if (password != null && !password.isBlank()) {
            if (!isStrongEnough(password)) {
                throw ApiException.badRequest("Password must be 8 to 72 characters with a letter and a number");
            }
            passwordHash = passwordEncoder.encode(password);
        }

        msg91Service.verifyAccessToken(otpToken, phone); // rejects an incorrect, expired or reused OTP

        User user = new User();
        user.setName(rawName.trim());
        user.setEmail(email);
        user.setPassword(passwordHash);
        user.setRole("USER");
        user.setCreatedAt(Instant.now());
        user.setEmailVerified(false);
        user.setPhone(phone);
        user.setPhoneVerified(true);

        user = userRepository.save(user);

        if (email != null) {
            accountService.sendVerificationEmail(user); // optional: the email can be verified later
        }

        return authService.sessionFor(user);
    }

    /** Adds Google to a signed-in account. Google's verified email can prove the account email. */
    public UserResponse linkGoogle(String userId, String credential) {
        User user = userRepository.findById(userId).orElseThrow(() -> ApiException.notFound("Account not found"));
        GoogleTokenVerifier.Identity google = googleVerifier.verify(credential);

        User owner = userRepository.findFirstByGoogleSub(google.subject());
        if (owner != null && !owner.getId().equals(user.getId())) {
            throw ApiException.conflict("This Google account is already linked to another SKP Shopping account");
        }
        if (user.getGoogleSub() != null && !user.getGoogleSub().equals(google.subject())) {
            throw ApiException.conflict("This account is already linked to a different Google account");
        }

        if (user.getEmail() == null) {
            User emailOwner = userRepository.findFirstByEmailIgnoreCase(google.email());
            if (emailOwner != null && !emailOwner.getId().equals(user.getId())) {
                throw ApiException.conflict("This Google email is already used by another account");
            }
            user.setEmail(google.email());
            user.setEmailVerified(true);
        } else if (google.email().equalsIgnoreCase(user.getEmail())) {
            user.setEmailVerified(true);
        }

        user.setGoogleSub(google.subject());
        return UserResponse.from(userRepository.save(user));
    }

    public VerificationStatus verificationStatus(String userId) {
        User user = userRepository.findById(userId).orElseThrow(() -> ApiException.notFound("Account not found"));
        return new VerificationStatus(
                user.getEmail(),
                user.getEmail() != null && user.isEmailVerifiedOrLegacy(),
                user.getPhone(),
                Boolean.TRUE.equals(user.getPhoneVerified()),
                user.getGoogleSub() != null);
    }

    private User newGoogleUser(GoogleTokenVerifier.Identity google) {
        String name = google.name() == null || google.name().isBlank()
                ? google.email().split("@")[0]
                : google.name().trim();

        User user = new User();
        user.setName(name.length() > 80 ? name.substring(0, 80) : name);
        user.setEmail(google.email());
        user.setEmailVerified(true);
        user.setGoogleSub(google.subject());
        user.setRole("USER");
        user.setCreatedAt(Instant.now());
        return user;
    }

    private void ensurePhoneFree(String phone, User user) {
        User other = userRepository.findFirstByPhone(phone);
        if (other != null && (user.getId() == null || !other.getId().equals(user.getId()))) {
            throw ApiException.conflict("This mobile number is already registered to another account");
        }
    }

    private static String requirePhone(String raw) {
        String phone = Msg91Service.normalizeIndianMobile(raw);
        if (phone == null) {
            throw ApiException.badRequest("Enter a valid 10-digit Indian mobile number");
        }
        return phone;
    }

    private static boolean isStrongEnough(String password) {
        return password.length() >= 8 && password.length() <= 72
                && password.matches(".*[A-Za-z].*") && password.matches(".*\\d.*");
    }
}
