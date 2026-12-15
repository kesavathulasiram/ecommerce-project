package ecommerce_backend.service;

import ecommerce_backend.dto.ChangePasswordRequest;
import ecommerce_backend.dto.RegisterRequest;
import ecommerce_backend.dto.UpdateProfileRequest;
import ecommerce_backend.dto.UserResponse;
import ecommerce_backend.exception.ApiException;
import ecommerce_backend.model.User;
import ecommerce_backend.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.Instant;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final RefreshTokenService refreshTokenService;

    public UserService(UserRepository userRepository,
                       PasswordEncoder passwordEncoder,
                       RefreshTokenService refreshTokenService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.refreshTokenService = refreshTokenService;
    }

    public static String normalizeEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase();
    }

    /** Public registration. The role is ALWAYS "USER" - any role sent by a client is ignored. */
    public UserResponse registerUser(RegisterRequest request) {
        String email = normalizeEmail(request.email());

        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw ApiException.conflict("An account with this email already exists");
        }

        User user = new User();
        user.setName(request.name().trim());
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(request.password()));
        user.setRole("USER");
        user.setCreatedAt(Instant.now());

        return UserResponse.from(userRepository.save(user));
    }

    public User getById(String id) {
        return userRepository.findById(id)
                .orElseThrow(() -> ApiException.unauthorized("Account no longer exists"));
    }

    public UserResponse updateProfile(String userId, UpdateProfileRequest request) {
        User user = getById(userId);
        user.setName(request.name().trim());
        return UserResponse.from(userRepository.save(user));
    }

    public void changePassword(String userId, ChangePasswordRequest request) {
        User user = getById(userId);

        if (!passwordEncoder.matches(request.currentPassword(), user.getPassword())) {
            throw ApiException.badRequest("Current password is incorrect");
        }

        user.setPassword(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);

        // Log the user out everywhere else
        refreshTokenService.revokeAll(userId);
    }
}
