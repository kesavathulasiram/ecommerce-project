package ecommerce_backend.controller;

import ecommerce_backend.dto.ChangePasswordRequest;
import ecommerce_backend.dto.UpdateProfileRequest;
import ecommerce_backend.dto.UserResponse;
import ecommerce_backend.security.SecurityUtils;
import ecommerce_backend.service.AccountService;
import ecommerce_backend.service.UserService;
import ecommerce_backend.dto.PhoneVerifyRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users/me")
public class ProfileController {

    private final UserService userService;
    private final AccountService accountService;

    public ProfileController(UserService userService, AccountService accountService) {
        this.userService = userService;
        this.accountService = accountService;
    }

    @PutMapping
    public UserResponse updateProfile(@Valid @RequestBody UpdateProfileRequest request) {
        return userService.updateProfile(SecurityUtils.currentUserId(), request);
    }

    @PutMapping("/password")
    public ResponseEntity<Void> changePassword(@Valid @RequestBody ChangePasswordRequest request) {
        throw UserController.passwordSignInRemoved();
    }

    /** Adds or changes the mobile number. It only counts after a successful MSG91 OTP verification. */
    @PutMapping("/phone")
    public UserResponse verifyPhone(@Valid @RequestBody PhoneVerifyRequest request) {
        return accountService.verifyPhone(SecurityUtils.currentUserId(), request);
    }
}
