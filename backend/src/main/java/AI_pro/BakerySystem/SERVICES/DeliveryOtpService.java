package AI_pro.BakerySystem.SERVICES;

import AI_pro.BakerySystem.ENTITY.OrderEntity;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class DeliveryOtpService {
    private static final String PURPOSE = "DELIVERY_CONFIRMATION";
    private final OtpChallengeService challenges;
    private final EmailService emailService;
    private final AwsSmsService smsService;

    public DeliveryOtpService(OtpChallengeService challenges, EmailService emailService, AwsSmsService smsService) {
        this.challenges = challenges;
        this.emailService = emailService;
        this.smsService = smsService;
    }

    public void issue(OrderEntity order) {
        String channel = normalizeChannel(order.getDeliveryOtpChannel());
        String destination = "SMS".equals(channel) ? order.getCustomerPhone() : order.getCustomerEmail();
        if (destination == null || destination.isBlank()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This order has no verified delivery OTP destination");
        }
        challenges.issue(PURPOSE, order.getId(), destination, null, code -> {
            if ("SMS".equals(channel)) smsService.sendOtp(destination, code);
            else emailService.sendDeliveryOtp(destination, code, order);
        });
    }

    public void verify(OrderEntity order, String code) {
        var challenge = challenges.verify(PURPOSE, order.getId(), code);
        String expected = "SMS".equals(normalizeChannel(order.getDeliveryOtpChannel()))
                ? order.getCustomerPhone() : order.getCustomerEmail();
        if (expected == null || !expected.equals(challenge.getDestination())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "The code is invalid or expired");
        }
    }

    public void clear(OrderEntity order) {
        challenges.delete(PURPOSE, order.getId());
    }

    public void sendConfirmation(OrderEntity order) {
        if (order.getCustomerEmail() == null || order.getCustomerEmail().isBlank()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "The order has no customer email for delivery confirmation");
        }
        emailService.sendDeliveryConfirmation(order.getCustomerEmail(), order);
    }

    private String normalizeChannel(String channel) {
        if ("SMS".equalsIgnoreCase(channel)) return "SMS";
        return "EMAIL";
    }
}
