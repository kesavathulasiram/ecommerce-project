package ecommerce_backend.controller;

import ecommerce_backend.dto.AuthResponse;
import ecommerce_backend.dto.GoogleLinkRequest;
import ecommerce_backend.dto.GoogleSignInRequest;
import ecommerce_backend.dto.MobileRegisterRequest;
import ecommerce_backend.dto.PhoneOtpLoginRequest;
import ecommerce_backend.dto.UserResponse;
import ecommerce_backend.security.RefreshCookieFactory;
import ecommerce_backend.security.SecurityUtils;
import ecommerce_backend.service.AuthService;
import ecommerce_backend.service.SocialAuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Google Sign-In and mobile OTP sign-in/registration, plus adding a second contact method from account settings. */
@RestController
@RequestMapping("/api")
public class SocialAuthController {

    private final SocialAuthService socialAuth;
    private final RefreshCookieFactory cookies;

    public SocialAuthController(SocialAuthService socialAuth, RefreshCookieFactory cookies) {
        this.socialAuth = socialAuth;
        this.cookies = cookies;
    }

    @PostMapping("/auth/google")
    public ResponseEntity<AuthResponse> signInWithGoogle(@Valid @RequestBody GoogleSignInRequest request) {
        return withSession(socialAuth.signInWithGoogle(request.credential(), request.phone(), request.otpToken()), HttpStatus.OK);
    }

    @PostMapping("/register/mobile")
    public ResponseEntity<AuthResponse> registerWithMobile(@Valid @RequestBody MobileRegisterRequest request) {
        return withSession(socialAuth.registerWithMobile(request.name(), request.phone(), request.otpToken(),
                request.password(), request.email()), HttpStatus.CREATED);
    }

    @PostMapping("/login/phone/otp")
    public ResponseEntity<AuthResponse> signInWithPhoneOtp(@Valid @RequestBody PhoneOtpLoginRequest request) {
        return withSession(socialAuth.signInWithPhoneOtp(request.phone(), request.otpToken()), HttpStatus.OK);
    }

    @PostMapping("/profile/google")
    public UserResponse linkGoogle(@Valid @RequestBody GoogleLinkRequest request) {
        return socialAuth.linkGoogle(SecurityUtils.currentUserId(), request.credential());
    }

    @GetMapping("/profile/verification")
    public SocialAuthService.VerificationStatus verification() {
        return socialAuth.verificationStatus(SecurityUtils.currentUserId());
    }

    private ResponseEntity<AuthResponse> withSession(AuthService.AuthResult result, HttpStatus status) {
        return ResponseEntity.status(status)
                .header(HttpHeaders.SET_COOKIE, cookies.create(result.refreshToken()).toString())
                .body(result.response());
    }
}
