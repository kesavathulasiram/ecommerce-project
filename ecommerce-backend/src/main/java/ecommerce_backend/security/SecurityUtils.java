package ecommerce_backend.security;

import ecommerce_backend.exception.ApiException;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

public final class SecurityUtils {

    private SecurityUtils() {
    }

    /** Id of the logged-in user (the JWT subject). The client can never choose this value. */
    public static String currentUserId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || authentication instanceof AnonymousAuthenticationToken) {
            throw ApiException.unauthorized("Authentication required");
        }

        return authentication.getName();
    }

    /** Id of the logged-in user, or null for anonymous visitors (for public endpoints). */
    public static String currentUserIdOrNull() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || authentication instanceof AnonymousAuthenticationToken) {
            return null;
        }

        return authentication.getName();
    }

    public static boolean isAdmin() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

        return authentication != null && authentication.getAuthorities().stream()
                .anyMatch(authority -> "ROLE_ADMIN".equals(authority.getAuthority()));
    }

    /** For legacy endpoints that still carry a userId in the path. */
    public static void requireSelf(String userId) {
        if (userId == null || !userId.equals(currentUserId())) {
            throw ApiException.forbidden("You can only access your own data");
        }
    }
}
