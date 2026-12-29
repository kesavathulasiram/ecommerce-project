package ecommerce_backend.service;

import org.springframework.web.util.HtmlUtils;

import java.util.List;

/** Professional HTML emails in the SKP navy + gold look. All user-provided text is HTML-escaped. */
public final class EmailTemplates {

    private EmailTemplates() {
    }

    private static String e(String value) {
        return value == null ? "" : HtmlUtils.htmlEscape(value);
    }

    private static String layout(String heading, String bodyHtml, String buttonText, String buttonUrl) {
        String button = (buttonText == null || buttonUrl == null) ? "" :
                "<p style=\"margin:28px 0;\"><a href=\"" + e(buttonUrl) + "\" style=\"background:#0B1F3A;color:#E3C15A;"
                        + "text-decoration:none;padding:13px 28px;border-radius:8px;font-weight:bold;display:inline-block;\">"
                        + e(buttonText) + "</a></p>"
                        + "<p style=\"font-size:12px;color:#666;word-break:break-all;\">If the button does not work, copy this link into your browser:<br>"
                        + e(buttonUrl) + "</p>";

        return "<!DOCTYPE html><html><body style=\"margin:0;padding:0;background:#f3f4f7;font-family:Arial,Helvetica,sans-serif;\">"
                + "<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" style=\"background:#f3f4f7;padding:24px 0;\"><tr><td align=\"center\">"
                + "<table role=\"presentation\" width=\"560\" cellpadding=\"0\" cellspacing=\"0\" style=\"max-width:560px;width:100%;background:#ffffff;border-radius:12px;overflow:hidden;\">"
                + "<tr><td style=\"background:#0B1F3A;padding:22px 28px;\"><span style=\"color:#C9A227;font-size:22px;font-weight:bold;letter-spacing:2px;\">SKP</span>"
                + "<span style=\"color:#ffffff;font-size:18px;letter-spacing:3px;margin-left:8px;\">SHOPPING</span></td></tr>"
                + "<tr><td style=\"padding:28px;color:#1b2430;font-size:15px;line-height:1.6;\">"
                + "<h2 style=\"margin:0 0 14px;color:#0B1F3A;\">" + e(heading) + "</h2>"
                + bodyHtml + button
                + "</td></tr>"
                + "<tr><td style=\"background:#f8f6ec;padding:16px 28px;font-size:12px;color:#6b6b6b;\">"
                + "You received this email because of activity on your SKP Shopping account. If this was not you, you can ignore this message."
                + "</td></tr></table></td></tr></table></body></html>";
    }

    public static String verifyEmail(String name, String url) {
        return layout("Verify your email address",
                "<p>Hi " + e(name) + ",</p><p>Thanks for creating your SKP Shopping account. Please confirm your email address to activate it. "
                        + "This link is valid for 24 hours and can be used once.</p>",
                "Verify my email", url);
    }

    public static String welcome(String name, String shopUrl) {
        return layout("Welcome to SKP Shopping",
                "<p>Hi " + e(name) + ",</p><p>Your account is verified and ready. Browse our collection and enjoy shopping with us.</p>",
                "Start shopping", shopUrl);
    }

    public static String passwordReset(String name, String url) {
        return layout("Reset your password",
                "<p>Hi " + e(name) + ",</p><p>We received a request to reset your password. This link is valid for 30 minutes and can be used once. "
                        + "If you did not ask for this, ignore this email - your password stays the same.</p>",
                "Choose a new password", url);
    }

    public static String orderConfirmation(String name, String orderId, String total, String payment, List<String> lines, String url) {
        StringBuilder items = new StringBuilder("<ul style=\"padding-left:18px;\">");
        for (String line : lines) {
            items.append("<li>").append(e(line)).append("</li>");
        }
        items.append("</ul>");

        return layout("Order confirmed",
                "<p>Hi " + e(name) + ",</p><p>Thank you! We have received your order <b>#" + e(orderId) + "</b>.</p>"
                        + items
                        + "<p><b>Total:</b> " + e(total) + "<br><b>Payment:</b> " + e(payment) + "</p>",
                "View order", url);
    }

    public static String paymentConfirmation(String name, String orderId, String amount, String paymentId, String url) {
        return layout("Payment received",
                "<p>Hi " + e(name) + ",</p><p>We have received your payment of <b>" + e(amount) + "</b> for order <b>#" + e(orderId)
                        + "</b>.</p><p style=\"color:#666;\">Payment reference: " + e(paymentId) + "</p>",
                "View order", url);
    }

    public static String orderStatus(String name, String orderId, String status, String url) {
        return layout("Your order is " + status.toLowerCase().replace('_', ' '),
                "<p>Hi " + e(name) + ",</p><p>The status of your order <b>#" + e(orderId) + "</b> is now <b>" + e(status.replace('_', ' ')) + "</b>.</p>",
                "Track order", url);
    }

    public static String returnUpdate(String name, String orderId, String type, String status, String note, String url) {
        return layout(type + " request update",
                "<p>Hi " + e(name) + ",</p><p>Your " + e(type.toLowerCase()) + " request for order <b>#" + e(orderId) + "</b> is now <b>"
                        + e(status.replace('_', ' ')) + "</b>.</p>" + (note == null || note.isBlank() ? "" : "<p>Note from our team: " + e(note) + "</p>"),
                "View details", url);
    }

    public static String refundUpdate(String name, String orderId, String amount, String status, String url) {
        return layout("Refund " + status.toLowerCase().replace('_', ' '),
                "<p>Hi " + e(name) + ",</p><p>The refund of <b>" + e(amount) + "</b> for order <b>#" + e(orderId) + "</b> is <b>"
                        + e(status.replace('_', ' ')) + "</b>. Refunds to the original payment method can take 5-7 working days to show in your account.</p>",
                "View order", url);
    }

    public static String contactReceived(String name) {
        return layout("We received your message",
                "<p>Hi " + e(name) + ",</p><p>Thank you for contacting SKP Shopping. Our support team will reply to this email address shortly.</p>",
                null, null);
    }
}
