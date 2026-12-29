package ecommerce_backend.controller;

import ecommerce_backend.dto.ForgotPasswordRequest;
import ecommerce_backend.dto.MessageResponse;
import ecommerce_backend.dto.ResendVerificationRequest;
import ecommerce_backend.dto.ResetPasswordRequest;
import ecommerce_backend.dto.VerifyEmailRequest;
import ecommerce_backend.service.AccountService;
import ecommerce_backend.service.Msg91Service;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/** Public endpoints for email verification, password reset and the OTP widget settings. */
@RestController
@RequestMapping("/api")
public class AccountController {

    private final AccountService accountService;
    private final Msg91Service msg91Service;

    public AccountController(AccountService accountService, Msg91Service msg91Service) {
        this.accountService = accountService;
        this.msg91Service = msg91Service;
    }

    @PostMapping("/auth/verify-email")
    public MessageResponse verifyEmail(@Valid @RequestBody VerifyEmailRequest request) {
        accountService.verifyEmail(request.token());
        return new MessageResponse("Your email is verified. You can log in now.");
    }

    @PostMapping("/auth/resend-verification")
    public MessageResponse resend(@Valid @RequestBody ResendVerificationRequest request, HttpServletRequest http) {
        accountService.resendVerification(request.email(), http.getRemoteAddr());
        return new MessageResponse("If that account needs verification, a new email has been sent.");
    }

    @PostMapping("/auth/forgot-password")
    public MessageResponse forgot(@Valid @RequestBody ForgotPasswordRequest request, HttpServletRequest http) {
        throw UserController.passwordSignInRemoved();
    }

    @PostMapping("/auth/reset-password")
    public MessageResponse reset(@Valid @RequestBody ResetPasswordRequest request, HttpServletRequest http) {
        throw UserController.passwordSignInRemoved();
    }

    /** Public widget values for the browser (never the AuthKey). */
    @GetMapping("/otp/config")
    public Map<String, Object> otpConfig() {
        return msg91Service.publicConfig(accountService.isPhoneRequired());
    }
}
