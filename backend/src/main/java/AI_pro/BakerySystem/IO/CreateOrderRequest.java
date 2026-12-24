package AI_pro.BakerySystem.IO;

import java.util.List;

public record CreateOrderRequest(
        String address,
        String deliveryCity,
        String paymentMethod,
        String couponCode,
        List<Item> items,
        String deliveryOtpChannel
) {
    public record Item(String productId, int qty) {
    }
}
