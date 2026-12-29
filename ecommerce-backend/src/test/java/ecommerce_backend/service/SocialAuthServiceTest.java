package ecommerce_backend.service;

import ecommerce_backend.exception.ApiException;
import ecommerce_backend.model.User;
import ecommerce_backend.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.any;
import static org.mockito.Mockito.anyString;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Scenarios for Google Sign-In and mobile OTP registration. Repositories, Google and MSG91 are mocked, so these tests
 * check the decisions the service makes; the real token and OTP checks are covered by their own classes.
 */
class SocialAuthServiceTest {

    private final UserRepository users = mock(UserRepository.class);
    private final GoogleTokenVerifier google = mock(GoogleTokenVerifier.class);
    private final Msg91Service msg91 = mock(Msg91Service.class);
    private final AuthService auth = mock(AuthService.class);
    private final AccountService accounts = mock(AccountService.class);
    private final PasswordEncoder encoder = mock(PasswordEncoder.class);

    private SocialAuthService service() {
        return new SocialAuthService(users, google, msg91, auth, accounts, encoder);
    }

    @Test
    void verifiedGoogleAccountCreatesAVerifiedUser() {
        when(google.verify("good")).thenReturn(new GoogleTokenVerifier.Identity("sub-1", "asha@gmail.com", "Asha"));
        when(users.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        service().signInWithGoogle("good", null, null);

        ArgumentCaptor<User> saved = ArgumentCaptor.forClass(User.class);
        verify(users).save(saved.capture());
        assertEquals("sub-1", saved.getValue().getGoogleSub());
        assertTrue(saved.getValue().getEmailVerified());
        verify(auth).sessionFor(any(User.class));
    }

    @Test
    void knownGoogleAccountSignsInWithoutCreatingAnotherUser() {
        User existing = new User("u5", "Asha", "asha@gmail.com", null, "USER");
        existing.setEmailVerified(true);
        existing.setGoogleSub("sub-5");
        when(google.verify("good")).thenReturn(new GoogleTokenVerifier.Identity("sub-5", "asha@gmail.com", "Asha"));
        when(users.findFirstByGoogleSub("sub-5")).thenReturn(existing);
        when(users.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        service().signInWithGoogle("good", null, null);

        ArgumentCaptor<User> saved = ArgumentCaptor.forClass(User.class);
        verify(users).save(saved.capture());
        assertEquals("u5", saved.getValue().getId());
    }

    @Test
    void googleCannotTakeOverAnAccountOwnedByAVerifiedMobile() {
        User local = new User("u1", "Someone", "victim@gmail.com", null, "USER");
        local.setEmailVerified(false);
        local.setPhoneVerified(true);
        when(google.verify("good")).thenReturn(new GoogleTokenVerifier.Identity("sub-2", "victim@gmail.com", "Victim"));
        when(users.findFirstByEmailIgnoreCase("victim@gmail.com")).thenReturn(local);

        assertThrows(ApiException.class, () -> service().signInWithGoogle("good", null, null));
        verify(users, never()).save(any(User.class));
    }

    @Test
    void googleVerifiesAnUnverifiedEmailAccountThatHasNoVerifiedMobile() {
        User legacy = new User("u7", "Legacy", "legacy@gmail.com", null, "USER");
        legacy.setEmailVerified(false);
        when(google.verify("good")).thenReturn(new GoogleTokenVerifier.Identity("sub-7", "legacy@gmail.com", "Legacy"));
        when(users.findFirstByEmailIgnoreCase("legacy@gmail.com")).thenReturn(legacy);
        when(users.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        service().signInWithGoogle("good", null, null);

        ArgumentCaptor<User> saved = ArgumentCaptor.forClass(User.class);
        verify(users).save(saved.capture());
        assertEquals("u7", saved.getValue().getId());
        assertEquals("sub-7", saved.getValue().getGoogleSub());
        assertTrue(saved.getValue().getEmailVerified());
    }

    @Test
    void invalidGoogleTokenIsRejectedBeforeAnythingIsSaved() {
        when(google.verify("forged"))
                .thenThrow(ApiException.unauthorized("Google sign-in could not be verified. Please try again."));

        assertThrows(ApiException.class, () -> service().signInWithGoogle("forged", null, null));
        verify(users, never()).save(any(User.class));
    }

    @Test
    void googleAndVerifiedMobileOtpBothCompleteOneAccount() {
        when(google.verify("good")).thenReturn(new GoogleTokenVerifier.Identity("sub-3", "ravi@gmail.com", "Ravi"));
        when(users.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        service().signInWithGoogle("good", "9876543210", "good-token");

        ArgumentCaptor<User> saved = ArgumentCaptor.forClass(User.class);
        verify(users).save(saved.capture());
        assertTrue(saved.getValue().getEmailVerified());
        assertTrue(saved.getValue().getPhoneVerified());
        verify(msg91).verifyAccessToken("good-token", "9876543210");
    }

    @Test
    void verifiedMobileOtpCompletesRegistration() {
        when(users.findFirstByPhone("9876543210")).thenReturn(null);
        when(users.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        service().registerWithMobile("Ravi", "+91 98765 43210", "good-token", null, null);

        ArgumentCaptor<User> saved = ArgumentCaptor.forClass(User.class);
        verify(users).save(saved.capture());
        assertEquals("9876543210", saved.getValue().getPhone());
        assertTrue(saved.getValue().getPhoneVerified());
        verify(msg91).verifyAccessToken("good-token", "9876543210");
        verify(auth).sessionFor(any(User.class));
    }

    @Test
    void incorrectOrExpiredOtpDoesNotCreateAnAccount() {
        when(users.findFirstByPhone("9876543210")).thenReturn(null);
        doThrow(ApiException.badRequest("The OTP could not be verified, has expired, or belongs to a different number"))
                .when(msg91).verifyAccessToken(anyString(), anyString());

        assertThrows(ApiException.class, () -> service().registerWithMobile("Ravi", "9876543210", "bad-token", null, null));
        verify(users, never()).save(any(User.class));
    }

    @Test
    void existingMobileNumberIsNotDuplicatedAndTheOtpIsNotSpent() {
        when(users.findFirstByPhone("9876543210")).thenReturn(new User("u9", "Old", null, null, "USER"));

        assertThrows(ApiException.class, () -> service().registerWithMobile("Ravi", "9876543210", "good-token", null, null));
        verify(msg91, never()).verifyAccessToken(anyString(), anyString());
        verify(users, never()).save(any(User.class));
    }

    @Test
    void mobileOtpLoginNeedsAnExistingVerifiedNumber() {
        when(users.findFirstByPhoneAndPhoneVerified("9876543210", Boolean.TRUE)).thenReturn(null);

        assertThrows(ApiException.class, () -> service().signInWithPhoneOtp("9876543210", "good-token"));
        verify(msg91, never()).verifyAccessToken(anyString(), anyString());
    }
}
