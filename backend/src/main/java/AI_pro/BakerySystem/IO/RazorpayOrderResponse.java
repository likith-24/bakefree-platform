package AI_pro.BakerySystem.IO;

public record RazorpayOrderResponse(
        String keyId,
        String razorpayOrderId,
        long amount,
        String currency,
        String receipt,
        String customerName,
        String customerEmail
) {
}
