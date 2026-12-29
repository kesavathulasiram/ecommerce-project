package ecommerce_backend.service;

import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.util.concurrent.CompletableFuture;

/**
 * Sends real email through SMTP (Gmail). It never pretends: send() returns false when the
 * credentials are missing or SMTP rejects the message, and the reason is logged (without secrets).
 */
@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);

    private final ObjectProvider<JavaMailSender> senderProvider;
    private final String username;
    private final String fromAddress;
    private final String frontendUrl;

    public EmailService(ObjectProvider<JavaMailSender> senderProvider,
                        @Value("${spring.mail.username:}") String username,
                        @Value("${app.mail.from:}") String from,
                        @Value("${app.frontend-url}") String frontendUrl) {
        this.senderProvider = senderProvider;
        this.username = username == null ? "" : username.trim();
        this.fromAddress = (from == null || from.isBlank()) ? this.username : from.trim();
        this.frontendUrl = frontendUrl.endsWith("/") ? frontendUrl.substring(0, frontendUrl.length() - 1) : frontendUrl;
    }

    public boolean isConfigured() {
        return !username.isEmpty() && senderProvider.getIfAvailable() != null;
    }

    /** Link to a page of the website, for example link("/reset-password?token=abc"). */
    public String link(String path) {
        return frontendUrl + path;
    }

    /** Sends now. Returns true only when the SMTP server accepted the message. */
    public boolean send(String to, String subject, String html) {
        if (to == null || to.isBlank()) {
            return false; // mobile-only accounts have no email address
        }

        JavaMailSender sender = senderProvider.getIfAvailable();

        if (sender == null || username.isEmpty()) {
            log.warn("Email not sent: SMTP is not configured (set MAIL_USERNAME and MAIL_PASSWORD)");
            return false;
        }

        try {
            MimeMessage message = sender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, "UTF-8");
            helper.setFrom(fromAddress, "SKP Shopping");
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(html, true);
            sender.send(message);
            return true;
        } catch (Exception e) {
            log.warn("Email to {} failed: {}", mask(to), e.getMessage());
            return false;
        }
    }

    /** Fire-and-forget for notification emails that must not slow down or fail a request. */
    public void sendAsync(String to, String subject, String html) {
        if (to == null || to.isBlank()) {
            return;
        }
        CompletableFuture.runAsync(() -> send(to, subject, html));
    }

    private static String mask(String email) {
        int at = email.indexOf('@');
        return at <= 1 ? "***" : email.charAt(0) + "***" + email.substring(at);
    }
}
