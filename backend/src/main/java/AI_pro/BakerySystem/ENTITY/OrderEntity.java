package AI_pro.BakerySystem.ENTITY;

import lombok.Data;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Data
@Document(collection = "orders")
public class OrderEntity {

    @Id
    private String id;
    private String orderNumber;
    private String customerId;
    private String customerName;
    private String customerEmail;
    private String customerPhone;
    private String deliveryOtpChannel;
    private boolean deliveryConfirmationEmailSent;
    private String deliveryConfirmationEmailStatus;
    private boolean orderConfirmationEmailSent;
    private String orderConfirmationEmailStatus;
    private List<OrderItem> items = new ArrayList<>();
    private String address;
    private String deliveryCity;
    private String paymentMethod;
    private String paymentStatus;
    private String checkoutRequestId;
    private String checkoutRequestFingerprint;
    private String razorpayOrderId;
    private String razorpayPaymentId;
    private String status;
    private double subtotal;
    private double discount;
    private double deliveryFee;
    private double total;
    private Instant createdAt;
    private Instant updatedAt;

    @Data
    public static class OrderItem {
        private String productId;
        private String name;
        private String category;
        private double price;
        private int qty;
    }
}
