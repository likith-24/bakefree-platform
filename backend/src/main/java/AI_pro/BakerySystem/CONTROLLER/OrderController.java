package AI_pro.BakerySystem.CONTROLLER;

import AI_pro.BakerySystem.ENTITY.OrderEntity;
import AI_pro.BakerySystem.ENTITY.BakeryEntity;
import AI_pro.BakerySystem.ENTITY.UserEntity;
import AI_pro.BakerySystem.IO.CreateOrderRequest;
import AI_pro.BakerySystem.IO.RazorpayCancelRequest;
import AI_pro.BakerySystem.IO.RazorpayOrderResponse;
import AI_pro.BakerySystem.IO.RazorpayVerifyRequest;
import AI_pro.BakerySystem.REPOSITORY.BakeryRepository;
import AI_pro.BakerySystem.REPOSITORY.OrderRepository;
import AI_pro.BakerySystem.REPOSITORY.UserRepository;
import AI_pro.BakerySystem.SERVICES.DeliveryAreaService;
import AI_pro.BakerySystem.SERVICES.AwsSmsService;
import AI_pro.BakerySystem.SERVICES.EmailOutboxService;
import AI_pro.BakerySystem.SERVICES.RazorpayGatewayService;
import jakarta.annotation.PostConstruct;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.index.Index;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.time.Instant;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderController {
    private static final Logger LOGGER = LoggerFactory.getLogger(OrderController.class);

    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final BakeryRepository bakeryRepository;
    private final MongoTemplate mongoTemplate;
    private final DeliveryAreaService deliveryAreaService;
    private final RazorpayGatewayService razorpayGatewayService;
    private final AwsSmsService smsService;
    private final EmailOutboxService emailOutboxService;
    private final JsonMapper jsonMapper;

    @PostConstruct
    void ensureCheckoutRequestIndex() {
        mongoTemplate.indexOps(OrderEntity.class)
                .ensureIndex(new Index().on("checkoutRequestId", Sort.Direction.ASC).unique().sparse());
    }

    @GetMapping({"", "/"})
    public List<OrderEntity> myOrders(Authentication authentication) {
        var customer = resolveCustomer(authentication);

        return orderRepository.findByCustomerIdOrderByCreatedAtDesc(customer.getId());
    }

    @PostMapping({"", "/"})
    public OrderEntity createOrder(
            @RequestBody CreateOrderRequest request,
            @RequestHeader(name = "Idempotency-Key", required = false) String idempotencyKey,
            Authentication authentication
    ) {
        if (request == null || !"COD".equalsIgnoreCase(request.paymentMethod())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Use Razorpay checkout for online payments; only COD orders can use this endpoint");
        }
        var customer = resolveCustomer(authentication);

        if (request.items() == null || request.items().isEmpty() || request.items().size() > 100) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Add at least one item to the order");
        }
        if (request.address() == null || request.address().isBlank() || request.address().length() > 500) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A valid delivery address is required");
        }
        if (request.deliveryCity() == null || request.deliveryCity().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a delivery city before placing your order");
        }
        String requestId = validateIdempotencyKey(idempotencyKey);
        String requestFingerprint = checkoutFingerprint(request, "COD");
        OrderEntity previousAttempt = findExistingCheckout(requestId, customer.getId(), requestFingerprint);
        if (previousAttempt != null) return previousAttempt;
        String deliveryCity = request.deliveryCity().trim();
        if (!deliveryAreaService.isServiceable(deliveryCity)) {
            throw new ResponseStatusException(
                    HttpStatus.UNPROCESSABLE_ENTITY,
                    "BakeFree delivery is not available in " + deliveryCity + " yet"
            );
        }

        List<OrderEntity.OrderItem> items = new ArrayList<>();
        double subtotal = 0;
        for (CreateOrderRequest.Item requestedItem : request.items()) {
            if (requestedItem == null || requestedItem.productId() == null
                    || requestedItem.qty() < 1 || requestedItem.qty() > 99) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Order item details are invalid");
            }

            var product = bakeryRepository.findById(requestedItem.productId())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND, "A product in the cart is no longer available"
                    ));
            var item = new OrderEntity.OrderItem();
            item.setProductId(product.getId());
            item.setName(product.getName());
            item.setCategory(product.getCategory());
            item.setPrice(product.getPrice());
            item.setQty(requestedItem.qty());
            items.add(item);
            subtotal += product.getPrice() * requestedItem.qty();
        }

        double discount = 0;
        if (request.couponCode() != null && !request.couponCode().isBlank()) {
            if (!"BAKE20".equalsIgnoreCase(request.couponCode().trim())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Coupon code is invalid");
            }
            discount = Math.round(subtotal * 0.2 * 100.0) / 100.0;
        }
        double deliveryFee = subtotal >= 599 ? 0 : 40;
        double total = Math.max(0, subtotal - discount + deliveryFee);

        Instant now = Instant.now();
        OrderEntity order = new OrderEntity();
        order.setOrderNumber("BF" + now.toEpochMilli());
        order.setCustomerId(customer.getId());
        order.setCustomerName(customer.getName());
        order.setCustomerEmail(customer.getEmail());
        setDeliveryContact(order, customer, request);
        order.setItems(items);
        order.setAddress(request.address().trim());
        order.setDeliveryCity(deliveryCity);
        order.setPaymentMethod("COD");
        order.setPaymentStatus("COD_PENDING");
        order.setCheckoutRequestId(requestId);
        order.setCheckoutRequestFingerprint(requestFingerprint);
        order.setStatus("PLACED");
        order.setSubtotal(Math.round(subtotal * 100.0) / 100.0);
        order.setDiscount(discount);
        order.setDeliveryFee(deliveryFee);
        order.setTotal(Math.round(total * 100.0) / 100.0);
        order.setCreatedAt(now);
        order.setUpdatedAt(now);
        List<StockReservation> reservations = new ArrayList<>();
        try {
            for (OrderEntity.OrderItem item : items) {
                reserveStock(item.getProductId(), item.getQty());
                reservations.add(new StockReservation(item.getProductId(), item.getQty()));
            }
        } catch (RuntimeException exception) {
            restoreStock(reservations);
            throw exception;
        }
        try {
            OrderEntity saved = orderRepository.save(order);
            queueOrderConfirmation(saved);
            return orderRepository.findById(saved.getId()).orElse(saved);
        } catch (DuplicateKeyException duplicate) {
            restoreStock(reservations);
            OrderEntity existing = findExistingCheckout(requestId, customer.getId(), requestFingerprint);
            if (existing != null) return existing;
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This checkout request is already being processed. Refresh your orders shortly.", duplicate);
        } catch (RuntimeException exception) {
            restoreStock(reservations);
            throw exception;
        }
    }

    @PostMapping({"/razorpay/orders", "/razorpay/order"})
    public RazorpayOrderResponse createRazorpayOrder(
            @RequestBody CreateOrderRequest request,
            @RequestHeader(name = "Idempotency-Key", required = false) String idempotencyKey,
            Authentication authentication
    ) {
        var customer = resolveCustomer(authentication);

        validateCheckoutRequest(request);
        String requestId = validateIdempotencyKey(idempotencyKey);
        String requestFingerprint = checkoutFingerprint(request, "RAZORPAY");
        OrderEntity previousAttempt = findExistingCheckout(requestId, customer.getId(), requestFingerprint);
        if (previousAttempt != null) {
            if (previousAttempt.getRazorpayOrderId() == null || previousAttempt.getRazorpayOrderId().isBlank()) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "This payment request is still being prepared. Retry in a moment.");
            }
            return razorpayResponseFor(previousAttempt, customer.getName(), customer.getEmail());
        }
        String deliveryCity = request.deliveryCity().trim();
        if (!deliveryAreaService.isServiceable(deliveryCity)) {
            throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY,
                    "BakeFree delivery is not available in " + deliveryCity + " yet");
        }

        List<OrderEntity.OrderItem> items = new ArrayList<>();
        double subtotal = 0;
        for (CreateOrderRequest.Item requestedItem : request.items()) {
            if (requestedItem == null || requestedItem.productId() == null
                    || requestedItem.qty() < 1 || requestedItem.qty() > 99) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Order item details are invalid");
            }
            BakeryEntity product = bakeryRepository.findById(requestedItem.productId())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND, "A product in the cart is no longer available"
                    ));
            if (product.getStock() < requestedItem.qty()) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "Only " + product.getStock() + " unit(s) remain for " + product.getName());
            }
            OrderEntity.OrderItem item = new OrderEntity.OrderItem();
            item.setProductId(product.getId());
            item.setName(product.getName());
            item.setCategory(product.getCategory());
            item.setPrice(product.getPrice());
            item.setQty(requestedItem.qty());
            items.add(item);
            subtotal += product.getPrice() * requestedItem.qty();
        }

        double discount = 0;
        if (request.couponCode() != null && !request.couponCode().isBlank()) {
            if (!"BAKE20".equalsIgnoreCase(request.couponCode().trim())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Coupon code is invalid");
            }
            discount = Math.round(subtotal * 0.2 * 100.0) / 100.0;
        }
        double deliveryFee = subtotal >= 599 ? 0 : 40;
        double total = Math.max(0, Math.round((subtotal - discount + deliveryFee) * 100.0) / 100.0);
        long amountMinor = Math.round(total * 100.0);
        if (amountMinor < 100) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "The order total is below Razorpay's minimum amount");
        }
        String localId = UUID.randomUUID().toString();
        String receipt = "BF" + UUID.randomUUID().toString().replace("-", "").substring(0, 18);
        Instant now = Instant.now();

        OrderEntity order = new OrderEntity();
        order.setId(localId);
        order.setOrderNumber(receipt);
        order.setCustomerId(customer.getId());
        order.setCustomerName(customer.getName());
        order.setCustomerEmail(customer.getEmail());
        setDeliveryContact(order, customer, request);
        order.setItems(items);
        order.setAddress(request.address().trim());
        order.setDeliveryCity(deliveryCity);
        order.setPaymentMethod("RAZORPAY");
        order.setPaymentStatus("PENDING");
        order.setCheckoutRequestId(requestId);
        order.setCheckoutRequestFingerprint(requestFingerprint);
        order.setStatus("PAYMENT_PENDING");
        order.setSubtotal(Math.round(subtotal * 100.0) / 100.0);
        order.setDiscount(discount);
        order.setDeliveryFee(deliveryFee);
        order.setTotal(total);
        order.setCreatedAt(now);
        order.setUpdatedAt(now);

        JsonNode gatewayOrder = razorpayGatewayService.createOrder(amountMinor, receipt,
                Map.of("bakefree_order_id", localId, "customer_id", customer.getId()));
        String razorpayOrderId = gatewayOrder.path("id").asText("");
        if (razorpayOrderId.isBlank()
                || gatewayOrder.path("amount").asLong(-1) != amountMinor
                || !"INR".equalsIgnoreCase(gatewayOrder.path("currency").asText(""))) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "Razorpay returned an invalid order response");
        }
        order.setRazorpayOrderId(razorpayOrderId);
        try {
            orderRepository.save(order);
        } catch (DuplicateKeyException duplicate) {
            OrderEntity existing = findExistingCheckout(requestId, customer.getId(), requestFingerprint);
            if (existing != null && existing.getRazorpayOrderId() != null && !existing.getRazorpayOrderId().isBlank()) {
                return razorpayResponseFor(existing, customer.getName(), customer.getEmail());
            }
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This payment request is already being processed. Please retry in a moment.", duplicate);
        }
        return razorpayResponseFor(order, customer.getName(), customer.getEmail());
    }

    @PostMapping("/razorpay/verify")
    public OrderEntity verifyRazorpayPayment(
            @RequestBody RazorpayVerifyRequest request,
            Authentication authentication
    ) {
        if (request == null || request.razorpayOrderId() == null
                || request.razorpayPaymentId() == null || request.razorpaySignature() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Razorpay verification details are required");
        }
        var customer = resolveCustomer(authentication);
        OrderEntity order = orderRepository
                .findByRazorpayOrderIdAndCustomerId(request.razorpayOrderId(), customer.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Checkout order was not found"));

        if (!razorpayGatewayService.verifyCheckoutSignature(
                request.razorpayOrderId(), request.razorpayPaymentId(), request.razorpaySignature())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Razorpay payment signature is invalid");
        }
        if ("PLACED".equalsIgnoreCase(order.getStatus())
                && request.razorpayPaymentId().equals(order.getRazorpayPaymentId())) {
            queueOrderConfirmation(order);
            return order;
        }
        if ("CANCELLED".equalsIgnoreCase(order.getStatus())) {
            JsonNode cancelledOrderPayment = razorpayGatewayService.fetchPayment(request.razorpayPaymentId());
            validateGatewayPayment(order, cancelledOrderPayment);
            if ("captured".equalsIgnoreCase(cancelledOrderPayment.path("status").asText())) {
                refundCapturedPayment(order, request.razorpayPaymentId());
            }
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This order was cancelled. Any captured payment has been sent for refund");
        }
        if (!"PAYMENT_PENDING".equalsIgnoreCase(order.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This checkout order is no longer awaiting payment");
        }

        JsonNode payment = razorpayGatewayService.fetchPayment(request.razorpayPaymentId());
        validateGatewayPayment(order, payment);
        if ("authorized".equalsIgnoreCase(payment.path("status").asText())) {
            payment = razorpayGatewayService.capturePayment(request.razorpayPaymentId(), Math.round(order.getTotal() * 100.0));
            validateGatewayPayment(order, payment);
        }
        if (!"captured".equalsIgnoreCase(payment.path("status").asText())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Razorpay has not confirmed a captured payment yet");
        }
        return completeCapturedOrder(order, request.razorpayPaymentId());
    }

    @PostMapping({"/razorpay/cancel", "/razorpay/cancels"})
    public void cancelRazorpayOrder(
            @RequestBody RazorpayCancelRequest request,
            Authentication authentication
    ) {
        if (request == null || request.razorpayOrderId() == null || request.razorpayOrderId().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Razorpay order id is required");
        }
        var customer = resolveCustomer(authentication);
        OrderEntity order = orderRepository
                .findByRazorpayOrderIdAndCustomerId(request.razorpayOrderId(), customer.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Checkout order was not found"));
        Query cancelPendingPayment = Query.query(Criteria.where("_id").is(order.getId())
                .and("status").is("PAYMENT_PENDING"));
        Update cancelUpdate = new Update().set("status", "CANCELLED")
                .set("paymentStatus", "USER_CANCELLED").set("updatedAt", Instant.now());
        mongoTemplate.findAndModify(cancelPendingPayment, cancelUpdate,
                FindAndModifyOptions.options().returnNew(true), OrderEntity.class);
    }

    @PostMapping("/razorpay/webhook")
    public void razorpayWebhook(
            @RequestBody byte[] rawBody,
            @RequestHeader(name = "X-Razorpay-Signature", required = false) String signature
    ) {
        if (!razorpayGatewayService.verifyWebhookSignature(rawBody, signature)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Razorpay webhook signature is invalid");
        }
        try {
            JsonNode event = jsonMapper.readTree(rawBody);
            if (!"payment.captured".equals(event.path("event").asText())) return;
            JsonNode entity = event.path("payload").path("payment").path("entity");
            String paymentId = entity.path("id").asText("");
            String orderId = entity.path("order_id").asText("");
            if (paymentId.isBlank() || orderId.isBlank()) return;
            OrderEntity order = orderRepository.findByRazorpayOrderId(orderId).orElse(null);
            if (order == null) return;
            JsonNode payment = razorpayGatewayService.fetchPayment(paymentId);
            validateGatewayPayment(order, payment);
            if ("captured".equalsIgnoreCase(payment.path("status").asText())) {
                if ("PAYMENT_PENDING".equalsIgnoreCase(order.getStatus())) {
                    completeCapturedOrder(order, paymentId);
                } else if ("CANCELLED".equalsIgnoreCase(order.getStatus())) {
                    refundCapturedPayment(order, paymentId);
                }
            }
        } catch (ResponseStatusException exception) {
            throw exception;
        } catch (Exception exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Razorpay webhook payload is invalid");
        }
    }

    private void validateCheckoutRequest(CreateOrderRequest request) {
        if (request == null || request.items() == null || request.items().isEmpty() || request.items().size() > 100) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Add at least one item to the order");
        }
        if (request.address() == null || request.address().isBlank() || request.address().length() > 500) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A valid delivery address is required");
        }
        if (request.deliveryCity() == null || request.deliveryCity().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a delivery city before placing your order");
        }
    }

    private String validateIdempotencyKey(String key) {
        if (key == null || !key.matches("[A-Za-z0-9._:-]{16,100}")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "A valid Idempotency-Key is required to submit checkout safely");
        }
        return key;
    }

    private String checkoutFingerprint(CreateOrderRequest request, String paymentMethod) {
        String items = request.items().stream()
                .map(item -> item == null ? "<invalid>" : String.valueOf(item.productId()) + ":" + item.qty())
                .sorted()
                .reduce((first, next) -> first + "," + next)
                .orElse("");
        String payload = String.join("\n",
                paymentMethod,
                request.address().trim(),
                request.deliveryCity().trim(),
                request.deliveryOtpChannel() == null ? "EMAIL" : request.deliveryOtpChannel().trim().toUpperCase(),
                request.couponCode() == null ? "" : request.couponCode().trim().toUpperCase(),
                items);
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest(payload.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 is not available", exception);
        }
    }

    private OrderEntity findExistingCheckout(String requestId, String customerId, String fingerprint) {
        OrderEntity existing = orderRepository.findByCheckoutRequestIdAndCustomerId(requestId, customerId)
                .orElse(null);
        if (existing != null && !fingerprint.equals(existing.getCheckoutRequestFingerprint())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This checkout key was already used for different order details");
        }
        return existing;
    }

    private RazorpayOrderResponse razorpayResponseFor(OrderEntity order, String customerName, String customerEmail) {
        if (!"PAYMENT_PENDING".equalsIgnoreCase(order.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This checkout is no longer awaiting payment. Refresh your orders before trying again.");
        }
        if (order.getRazorpayOrderId() == null || order.getRazorpayOrderId().isBlank()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This payment request is still being prepared. Retry in a moment.");
        }
        String resolvedName = (customerName != null && !customerName.isBlank())
                ? customerName.trim()
                : (customerEmail != null && customerEmail.contains("@")
                        ? customerEmail.substring(0, customerEmail.indexOf('@'))
                        : "Customer");
        return new RazorpayOrderResponse(
                razorpayGatewayService.publicKeyId(), order.getRazorpayOrderId(),
                Math.round(order.getTotal() * 100.0), "INR", order.getOrderNumber(),
                resolvedName, customerEmail);
    }

    private void setDeliveryContact(OrderEntity order, AI_pro.BakerySystem.ENTITY.UserEntity customer,
                                    CreateOrderRequest request) {
        String channel = request.deliveryOtpChannel() == null ? "EMAIL" : request.deliveryOtpChannel().trim().toUpperCase();
        if (!"EMAIL".equals(channel) && !"SMS".equals(channel)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose email or SMS for delivery verification");
        }
        if (customer.isPhoneVerified()) order.setCustomerPhone(customer.getPhoneNumber());
        if ("SMS".equals(channel)) {
            if (!smsService.isEnabled()) {
                throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                        "SMS delivery verification is not configured. Choose email instead.");
            }
            if (!customer.isPhoneVerified() || customer.getPhoneNumber() == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Verify a phone number in your account before choosing SMS delivery verification");
            }
        }
        if (customer.getEmail() == null || customer.getEmail().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "An email address is required for order updates");
        }
        if ("EMAIL".equals(channel) && !customer.isEmailVerified()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Verify your account email before using email delivery confirmation");
        }
        order.setDeliveryOtpChannel(channel);
    }

    private void validateGatewayPayment(OrderEntity order, JsonNode payment) {
        long expectedAmount = Math.round(order.getTotal() * 100.0);
        if (!order.getRazorpayOrderId().equals(payment.path("order_id").asText())
                || payment.path("amount").asLong(-1) != expectedAmount
                || !"INR".equalsIgnoreCase(payment.path("currency").asText())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Razorpay payment does not match the server order amount");
        }
    }

    private OrderEntity completeCapturedOrder(OrderEntity order, String paymentId) {
        if ("PLACED".equalsIgnoreCase(order.getStatus())
                && paymentId.equals(order.getRazorpayPaymentId())) {
            queueOrderConfirmation(order);
            return order;
        }

        if ("CANCELLED".equalsIgnoreCase(order.getStatus())) {
            refundCapturedPayment(order, paymentId);
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This order was cancelled. Razorpay has been asked to refund the captured payment");
        }

        Query claim = Query.query(Criteria.where("_id").is(order.getId())
                .and("status").is("PAYMENT_PENDING"));
        Update claimUpdate = new Update().set("status", "PAYMENT_VERIFYING")
                .set("razorpayPaymentId", paymentId).set("updatedAt", Instant.now());
        OrderEntity claimed = mongoTemplate.findAndModify(claim, claimUpdate,
                FindAndModifyOptions.options().returnNew(true), OrderEntity.class);
        if (claimed == null) {
            OrderEntity current = orderRepository.findById(order.getId()).orElse(order);
            if ("PLACED".equalsIgnoreCase(current.getStatus())
                    && paymentId.equals(current.getRazorpayPaymentId())) {
                queueOrderConfirmation(current);
                return current;
            }
            if ("CANCELLED".equalsIgnoreCase(current.getStatus())) {
                refundCapturedPayment(current, paymentId);
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "This order was cancelled. Any captured payment has been sent for refund");
            }
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Payment verification is already in progress. Refresh your orders in a moment");
        }

        List<StockReservation> reservations = new ArrayList<>();
        try {
            for (OrderEntity.OrderItem item : claimed.getItems()) {
                reserveStock(item.getProductId(), item.getQty());
                reservations.add(new StockReservation(item.getProductId(), item.getQty()));
            }
        } catch (RuntimeException exception) {
            restoreStock(reservations);
            claimed.setStatus("CANCELLED");
            claimed.setPaymentStatus("REFUND_INITIATED");
            claimed.setUpdatedAt(Instant.now());
            orderRepository.save(claimed);
            try {
                razorpayGatewayService.refundPayment(paymentId,
                        Math.round(claimed.getTotal() * 100.0), claimed.getOrderNumber());
            } catch (RuntimeException refundException) {
                claimed.setPaymentStatus("REFUND_REVIEW_REQUIRED");
                claimed.setUpdatedAt(Instant.now());
                orderRepository.save(claimed);
            }
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Payment was captured, but stock changed before checkout. A refund has been initiated");
        }

        claimed.setStatus("PLACED");
        claimed.setPaymentStatus("CAPTURED");
        claimed.setPaymentMethod("RAZORPAY");
        claimed.setRazorpayPaymentId(paymentId);
        claimed.setUpdatedAt(Instant.now());
        OrderEntity saved = orderRepository.save(claimed);
        queueOrderConfirmation(saved);
        return orderRepository.findById(saved.getId()).orElse(saved);
    }

    private void queueOrderConfirmation(OrderEntity order) {
        try {
            order.setOrderConfirmationEmailSent(false);
            order.setOrderConfirmationEmailStatus("QUEUED");
            order.setUpdatedAt(Instant.now());
            orderRepository.save(order);
            var queuedMail = emailOutboxService.enqueueOrderConfirmation(order);
            if ("SENT".equals(queuedMail.getStatus())) {
                order.setOrderConfirmationEmailSent(true);
                order.setOrderConfirmationEmailStatus("SENT");
                order.setUpdatedAt(Instant.now());
                orderRepository.save(order);
            }
        } catch (RuntimeException queueFailure) {
            order.setOrderConfirmationEmailSent(false);
            order.setOrderConfirmationEmailStatus("FAILED");
            order.setUpdatedAt(Instant.now());
            try {
                orderRepository.save(order);
            } catch (RuntimeException statusFailure) {
                LOGGER.warn("Could not save order email status for {}", order.getOrderNumber());
            }
            LOGGER.warn("Could not queue order confirmation for {}", order.getOrderNumber());
        }
    }

    private void refundCapturedPayment(OrderEntity order, String paymentId) {
        if (paymentId.equals(order.getRazorpayPaymentId())
                && ("REFUND_INITIATED".equalsIgnoreCase(order.getPaymentStatus())
                || "REFUND_REVIEW_REQUIRED".equalsIgnoreCase(order.getPaymentStatus()))) return;
        try {
            razorpayGatewayService.refundPayment(paymentId,
                    Math.round(order.getTotal() * 100.0), order.getOrderNumber());
            order.setPaymentStatus("REFUND_INITIATED");
        } catch (RuntimeException exception) {
            order.setPaymentStatus("REFUND_REVIEW_REQUIRED");
        }
        order.setRazorpayPaymentId(paymentId);
        order.setUpdatedAt(Instant.now());
        orderRepository.save(order);
    }

    private void reserveStock(String productId, int quantity) {
        Query query = Query.query(Criteria.where("_id").is(productId).and("stock").gte(quantity));
        Update update = new Update().inc("stock", -quantity);
        BakeryEntity updated = mongoTemplate.findAndModify(
                query,
                update,
                FindAndModifyOptions.options().returnNew(true),
                BakeryEntity.class
        );
        if (updated == null) {
            int available = bakeryRepository.findById(productId)
                    .map(BakeryEntity::getStock)
                    .orElse(0);
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Only " + available + " unit(s) remain for this product"
            );
        }
    }

    private void restoreStock(List<StockReservation> reservations) {
        for (StockReservation reservation : reservations) {
            mongoTemplate.updateFirst(
                    Query.query(Criteria.where("_id").is(reservation.productId())),
                    new Update().inc("stock", reservation.quantity()),
                    BakeryEntity.class
            );
        }
    }

    private record StockReservation(String productId, int quantity) { }

    private UserEntity resolveCustomer(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication is required");
        }

        Object principal = authentication.getPrincipal();
        UserEntity user = null;

        if (principal instanceof OAuth2User oauth2User) {
            String googleId = oauth2User.getAttribute("sub");
            if (googleId != null && !googleId.isBlank()) {
                user = userRepository.findByGoogleId(googleId).orElse(null);
            }
            if (user == null) {
                String email = oauth2User.getAttribute("email");
                if (email != null && !email.isBlank()) {
                    user = userRepository.findByEmailIgnoreCase(email.trim()).orElse(null);
                }
            }
        }

        if (user == null && principal instanceof String principalEmail && principalEmail.contains("@")) {
            user = userRepository.findByEmailIgnoreCase(principalEmail.trim()).orElse(null);
        }

        if (user == null && authentication.getName() != null) {
            String authName = authentication.getName().trim();
            if (authName.contains("@")) {
                user = userRepository.findByEmailIgnoreCase(authName).orElse(null);
            } else {
                user = userRepository.findByGoogleId(authName).orElse(null);
            }
        }

        if (user == null) {
            try {
                String fallbackEmail = resolveEmail(authentication);
                if (fallbackEmail != null && !fallbackEmail.isBlank()) {
                    user = userRepository.findByEmailIgnoreCase(fallbackEmail.trim()).orElse(null);
                }
            } catch (Exception ignored) {
            }
        }

        if (user == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in before starting checkout");
        }
        return user;
    }

    private String resolveEmail(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication is required");
        }

        Object principal = authentication.getPrincipal();
        if (principal instanceof OAuth2User oauth2User) {
            String email = oauth2User.getAttribute("email");
            if (email != null && !email.isBlank()) return email;
        }
        if (principal instanceof String email && email.contains("@")) return email;
        if (authentication.getName() != null && authentication.getName().contains("@")) {
            return authentication.getName();
        }
        throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Unable to identify the signed-in account");
    }
}
