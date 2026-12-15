package ecommerce_backend.controller;

import ecommerce_backend.dto.AuthResponse;
import ecommerce_backend.dto.LoginRequest;
import ecommerce_backend.dto.RegisterRequest;
import ecommerce_backend.dto.UserResponse;
import ecommerce_backend.security.RefreshCookieFactory;
import ecommerce_backend.service.AuthService;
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
    private final AuthService authService;
    private final RefreshCookieFactory cookies;

    public UserController(UserService userService, AuthService authService, RefreshCookieFactory cookies) {
        this.userService = userService;
        this.authService = authService;
        this.cookies = cookies;
    }

    @PostMapping("/register")
    public ResponseEntity<UserResponse> registerUser(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(userService.registerUser(request));
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> loginUser(@Valid @RequestBody LoginRequest request) {
        AuthService.AuthResult result = authService.login(request.email(), request.password());

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookies.create(result.refreshToken()).toString())
                .body(result.response());
    }
}
