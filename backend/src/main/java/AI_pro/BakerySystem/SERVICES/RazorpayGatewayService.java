package AI_pro.BakerySystem.SERVICES;

import tools.jackson.databind.JsonNode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.Locale;
import java.util.Map;

@Service
public class RazorpayGatewayService {

    private final String keyId;
    private final String keySecret;
    private final String webhookSecret;
    private final RestClient client;

    public RazorpayGatewayService(
            @Value("${razorpay.key-id:}") String keyId,
            @Value("${razorpay.key-secret:}") String keySecret,
            @Value("${razorpay.webhook-secret:}") String webhookSecret
    ) {
        this.keyId = keyId == null ? "" : keyId.trim();
        this.keySecret = keySecret == null ? "" : keySecret.trim();
        this.webhookSecret = webhookSecret == null ? "" : webhookSecret.trim();
        this.client = RestClient.builder()
                .baseUrl("https://api.razorpay.com/v1")
                .defaultHeaders(headers -> headers.setBasicAuth(this.keyId, this.keySecret))
                .build();
    }

    public String publicKeyId() {
        requireApiCredentials();
        return keyId;
    }

    public JsonNode createOrder(long amountMinor, String receipt, Map<String, String> notes) {
        requireApiCredentials();
        return post("/orders", Map.of(
                "amount", amountMinor,
                "currency", "INR",
                "receipt", receipt,
                "notes", notes
        ));
    }

    public JsonNode fetchPayment(String paymentId) {
        requireApiCredentials();
        return get("/payments/{paymentId}", paymentId);
    }

    public JsonNode capturePayment(String paymentId, long amountMinor) {
        requireApiCredentials();
        return post("/payments/{paymentId}/capture", Map.of(
                "amount", amountMinor,
                "currency", "INR"
        ), paymentId);
    }

    public JsonNode refundPayment(String paymentId, long amountMinor, String receipt) {
        requireApiCredentials();
        return post("/payments/{paymentId}/refund", Map.of(
                "amount", amountMinor,
                "notes", Map.of("order_receipt", receipt, "reason", "BakeFree could not fulfill the paid order")
        ), paymentId);
    }

    public boolean verifyCheckoutSignature(String orderId, String paymentId, String signature) {
        requireApiCredentials();
        return verifyHmac(orderId + "|" + paymentId, signature, keySecret);
    }

    public boolean verifyWebhookSignature(byte[] rawBody, String signature) {
        if (webhookSecret.isBlank()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Razorpay webhook secret is not configured");
        }
        return verifyHmac(new String(rawBody, StandardCharsets.UTF_8), signature, webhookSecret);
    }

    private JsonNode get(String path, Object... uriVariables) {
        try {
            JsonNode response = client.get().uri(path, uriVariables).retrieve().body(JsonNode.class);
            if (response == null) throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Razorpay returned an empty response");
            return response;
        } catch (RestClientResponseException exception) {
            throw gatewayError(exception);
        }
    }

    private JsonNode post(String path, Map<String, ?> body) {
        return post(path, body, new Object[0]);
    }

    private JsonNode post(String path, Map<String, ?> body, Object... uriVariables) {
        try {
            JsonNode response = client.post().uri(path, uriVariables)
                    .body(body)
                    .retrieve()
                    .body(JsonNode.class);
            if (response == null) throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Razorpay returned an empty response");
            return response;
        } catch (RestClientResponseException exception) {
            throw gatewayError(exception);
        }
    }

    private ResponseStatusException gatewayError(RestClientResponseException exception) {
        // Provider response bodies can contain account details; do not return them to the browser.
        HttpStatus status = exception.getStatusCode().is4xxClientError()
                ? HttpStatus.BAD_GATEWAY : HttpStatus.SERVICE_UNAVAILABLE;
        return new ResponseStatusException(status, "Razorpay could not complete the payment request");
    }

    private void requireApiCredentials() {
        if (keyId.isBlank() || keySecret.isBlank()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Razorpay is not configured on the server");
        }
    }

    private boolean verifyHmac(String payload, String suppliedSignature, String secret) {
        if (suppliedSignature == null || !suppliedSignature.matches("(?i)[a-f0-9]{64}")) return false;
        try {
            Mac hmac = Mac.getInstance("HmacSHA256");
            hmac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] expected = HexFormat.of().formatHex(hmac.doFinal(payload.getBytes(StandardCharsets.UTF_8)))
                    .toLowerCase(Locale.ROOT).getBytes(StandardCharsets.US_ASCII);
            byte[] actual = suppliedSignature.toLowerCase(Locale.ROOT).getBytes(StandardCharsets.US_ASCII);
            return MessageDigest.isEqual(expected, actual);
        } catch (Exception exception) {
            throw new IllegalStateException("Could not verify Razorpay signature", exception);
        }
    }
}
