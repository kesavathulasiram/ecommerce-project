package ecommerce_backend.dto;

import ecommerce_backend.model.User;

/** What the client is allowed to know about a user - never the password hash. */
public record UserResponse(String id, String name, String email, String role,
                           boolean emailVerified, String phone, boolean phoneVerified) {

    public static UserResponse from(User user) {
        return new UserResponse(user.getId(), user.getName(), user.getEmail(), user.getRole(),
                user.isEmailVerifiedOrLegacy(), user.getPhone(), Boolean.TRUE.equals(user.getPhoneVerified()));
    }
}
