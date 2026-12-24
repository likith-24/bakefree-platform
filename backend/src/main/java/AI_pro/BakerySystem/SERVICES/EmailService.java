package AI_pro.BakerySystem.SERVICES;

import AI_pro.BakerySystem.ENTITY.OrderEntity;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import java.text.NumberFormat;
import java.util.List;
import java.util.Locale;

@Service
public class EmailService {

    private final JavaMailSender mailSender;

    @Value("${app.mail.from:orders@example.invalid}")
    private String fromEmail;

    public EmailService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    public void sendOtp(
            String email,
            String otp,
            String purpose
    ) {

        SimpleMailMessage message =
                new SimpleMailMessage();

        message.setFrom(fromEmail);
        message.setTo(email);

        if ("VERIFY_EMAIL".equals(purpose)) {

            message.setSubject(
                    "BakeFree - Verify Your Email"
            );

            message.setText(
                    "Hello,\n\n" +
                            "Your BakeFree email verification code is:\n\n" +
                            otp +
                            "\n\n" +
                            "This code will expire in 10 minutes.\n\n" +
                            "If you did not create a BakeFree account, " +
                            "please ignore this email.\n\n" +
                            "BakeFree Team"
            );

        } else if ("RESET_PASSWORD".equals(purpose)) {

            message.setSubject(
                    "BakeFree - Password Reset"
            );

            message.setText(
                    "Hello,\n\n" +
                            "Your BakeFree password reset code is:\n\n" +
                            otp +
                            "\n\n" +
                            "This code will expire in 10 minutes.\n\n" +
                            "If you did not request a password reset, " +
                            "please ignore this email.\n\n" +
                            "BakeFree Team"
            );
        }

        mailSender.send(message);
    }

    public void sendDeliveryOtp(String email, String otp, OrderEntity order) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(fromEmail);
        message.setTo(email);
        message.setSubject("BakeFree order " + order.getOrderNumber() + " is out for delivery");
        message.setText("Hello " + customerName(order) + ",\n\n"
                + "Your BakeFree order " + order.getOrderNumber() + " is out for delivery.\n\n"
                + "YOUR ORDER\n" + formatItems(order.getItems()) + "\n"
                + "Order total: " + formatRupees(order.getTotal()) + "\n"
                + "Delivery area: " + safeText(order.getDeliveryCity(), "your selected area") + "\n\n"
                + "DELIVERY CONFIRMATION CODE\n" + otp + "\n\n"
                + "This code has no time limit. It is valid once for this order while it is out for delivery. "
                + "Share it with the delivery person only after your order has physically arrived. "
                + "If needed, ask BakeFree support to resend the code.\n\nBakeFree Team");
        mailSender.send(message);
    }

    public void sendDeliveryConfirmation(String email, OrderEntity order) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(fromEmail);
        message.setTo(email);
        message.setSubject("BakeFree order " + order.getOrderNumber() + " has been delivered");
        message.setText("Hello " + customerName(order) + ",\n\n"
                + "Your BakeFree order " + order.getOrderNumber() + " has been confirmed as delivered.\n\n"
                + "ITEMS DELIVERED\n" + formatItems(order.getItems()) + "\n"
                + "Order total: " + formatRupees(order.getTotal()) + "\n"
                + "Delivery area: " + safeText(order.getDeliveryCity(), "your selected area") + "\n\n"
                + "Thank you for choosing BakeFree. If anything is missing or incorrect, please contact support and mention order "
                + order.getOrderNumber() + ".\n\nBakeFree Team");
        mailSender.send(message);
    }

    public void sendOrderPlacedConfirmation(String email, OrderEntity order) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(fromEmail);
        message.setTo(email);
        message.setSubject("BakeFree order " + safeText(order.getOrderNumber(), "confirmation") + " is confirmed");
        String paymentSummary = "RAZORPAY".equalsIgnoreCase(order.getPaymentMethod())
                ? "Payment received" : "Cash on delivery";
        message.setText("Hello " + customerName(order) + ",\n\n"
                + "Your BakeFree order is confirmed and our bakery team is preparing it.\n\n"
                + "ORDER " + safeText(order.getOrderNumber(), "") + "\n"
                + "ITEMS\n" + formatItems(order.getItems()) + "\n"
                + "Order total: " + formatRupees(order.getTotal()) + "\n"
                + "Payment: " + paymentSummary + "\n"
                + "Delivery area: " + safeText(order.getDeliveryCity(), "your selected area") + "\n"
                + "Delivery address: " + safeText(order.getAddress(), "as provided at checkout") + "\n\n"
                + "You can follow the order status from your BakeFree account.\n\nBakeFree Team");
        mailSender.send(message);
    }

    private String formatItems(List<OrderEntity.OrderItem> items) {
        if (items == null || items.isEmpty()) return "Bakery order";
        return items.stream()
                .map(item -> "• " + safeText(item.getName(), "Bakery item") + " × " + item.getQty()
                        + " — " + formatRupees(item.getPrice() * item.getQty()))
                .reduce((first, next) -> first + "\n" + next)
                .orElse("Bakery order");
    }

    private String customerName(OrderEntity order) {
        String name = safeText(order.getCustomerName(), "there").trim();
        return name.isBlank() ? "there" : name;
    }

    private String safeText(String value, String fallback) {
        if (value == null || value.isBlank()) return fallback;
        return value.replaceAll("[\\r\\n]", " ").trim();
    }

    private String formatRupees(double amount) {
        return NumberFormat.getCurrencyInstance(Locale.forLanguageTag("en-IN")).format(amount);
    }
}
