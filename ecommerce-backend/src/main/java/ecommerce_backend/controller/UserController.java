package ecommerce_backend.controller;
import ecommerce_backend.exception.ApiException;

import ecommerce_backend.dto.AuthResponse;
import ecommerce_backend.dto.LoginRequest;
import ecommerce_backend.dto.PhoneLoginRequest;
import ecommerce_backend.dto.RegisterRequest;
import ecommerce_backend.dto.UserResponse;
import ecommerce_backend.security.RefreshCookieFactory;
import ecommerce_backend.service.AccountService;
import ecommerce_backend.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import ecommerce_backend.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Public endpoints: register and login (same paths as before). */
@RestController
@RequestMapping("/api")
public class UserController {

    private final UserService userService;
    private final AccountService accountService;
    private final AuthService authService;
    private final RefreshCookieFactory cookies;

    public UserController(UserService userService, AccountService accountService, AuthService authService, RefreshCookieFactory cookies) {
        this.userService = userService;
        this.accountService = accountService;
        this.authService = authService;
        this.cookies = cookies;
    }

    @PostMapping("/register")
    public ResponseEntity<UserResponse> registerUser(@Valid @RequestBody RegisterRequest request, HttpServletRequest http) {
        throw passwordSignInRemoved();
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> loginUser(@Valid @RequestBody LoginRequest request) {
        throw passwordSignInRemoved();
    }

    @PostMapping("/login/phone")
    public ResponseEntity<AuthResponse> loginWithPhone(@Valid @RequestBody PhoneLoginRequest request) {
        throw passwordSignInRemoved();
    }

    /** Email and password sign-in and registration were removed. Users sign in with Google or a mobile OTP. */
    static ApiException passwordSignInRemoved() {
        return new ApiException(HttpStatus.GONE,
                "Email and password sign-in are no longer available. Continue with Google or a mobile OTP.",
                "PASSWORD_AUTH_REMOVED");
    }

    static String clientIp(HttpServletRequest request) {
        return request.getRemoteAddr();
    }
}
