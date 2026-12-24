package AI_pro.BakerySystem.SERVICES;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import jakarta.annotation.PreDestroy;
import software.amazon.awssdk.auth.credentials.DefaultCredentialsProvider;
import software.amazon.awssdk.core.client.config.ClientOverrideConfiguration;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.sns.SnsClient;
import software.amazon.awssdk.services.sns.model.MessageAttributeValue;
import software.amazon.awssdk.services.sns.model.PublishRequest;

import java.time.Duration;
import java.util.Map;

@Service
public class AwsSmsService {
    private final boolean enabled;
    private final String region;
    private final String senderId;
    private final String entityId;
    private final String templateId;
    private final String messageTemplate;
    private final String maxPrice;
    private volatile SnsClient snsClient;

    public AwsSmsService(
            @Value("${aws.sms.enabled:false}") boolean enabled,
            @Value("${aws.sms.region:${aws.region:ap-south-1}}") String region,
            @Value("${aws.sms.sender-id:}") String senderId,
            @Value("${aws.sms.entity-id:}") String entityId,
            @Value("${aws.sms.template-id:}") String templateId,
            @Value("${aws.sms.message-template:BakeFree one-time verification code: OTP_CODE. Do not share it except with your BakeFree delivery partner when your order arrives.}") String messageTemplate,
            @Value("${aws.sms.max-price:0.10}") String maxPrice
    ) {
        this.enabled = enabled;
        this.region = region;
        this.senderId = senderId;
        this.entityId = entityId;
        this.templateId = templateId;
        this.messageTemplate = messageTemplate;
        this.maxPrice = maxPrice;
    }

    public boolean isEnabled() {
        return enabled && !senderId.isBlank() && !entityId.isBlank()
                && !templateId.isBlank() && messageTemplate.contains("OTP_CODE");
    }

    public void sendOtp(String phoneNumber, String code) {
        if (!isEnabled()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "SMS verification is not configured. Use email verification or configure AWS SMS.");
        }
        if (phoneNumber == null || !phoneNumber.matches("\\+91[6-9][0-9]{9}")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A verified Indian mobile number is required");
        }

        // India DLT rejects bodies that differ from the registered template. Keep one
        // configured, exact template for sign-in, phone verification, and delivery.
        String message = messageTemplate.replace("OTP_CODE", code);
        Map<String, MessageAttributeValue> attributes = Map.of(
                "AWS.SNS.SMS.SMSType", textAttribute("Transactional"),
                "AWS.SNS.SMS.SenderID", textAttribute(senderId),
                "AWS.MM.SMS.EntityId", textAttribute(entityId),
                "AWS.MM.SMS.TemplateId", textAttribute(templateId),
                "AWS.SNS.SMS.MaxPrice", textAttribute(maxPrice)
        );

        try {
            client().publish(PublishRequest.builder()
                    .phoneNumber(phoneNumber)
                    .message(message)
                    .messageAttributes(attributes)
                    .build());
        } catch (RuntimeException exception) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "AWS could not send the SMS verification code", exception);
        }
    }

    private SnsClient client() {
        SnsClient current = snsClient;
        if (current != null) return current;
        synchronized (this) {
            if (snsClient == null) {
                snsClient = SnsClient.builder()
                        .region(Region.of(region))
                        .credentialsProvider(DefaultCredentialsProvider.create())
                        .overrideConfiguration(ClientOverrideConfiguration.builder()
                                .apiCallTimeout(Duration.ofSeconds(12))
                                .apiCallAttemptTimeout(Duration.ofSeconds(8))
                                .build())
                        .build();
            }
            return snsClient;
        }
    }

    @PreDestroy
    void closeClient() {
        if (snsClient != null) snsClient.close();
    }

    private MessageAttributeValue textAttribute(String value) {
        return MessageAttributeValue.builder().dataType("String").stringValue(value).build();
    }
}
