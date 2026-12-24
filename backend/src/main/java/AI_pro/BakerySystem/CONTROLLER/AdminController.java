package AI_pro.BakerySystem.CONTROLLER;

import AI_pro.BakerySystem.ENTITY.OrderEntity;
import AI_pro.BakerySystem.ENTITY.BakeryEntity;
import AI_pro.BakerySystem.ENTITY.UserEntity;
import AI_pro.BakerySystem.CONFIG.SecurityRoles;
import AI_pro.BakerySystem.IO.OrderStatusRequest;
import AI_pro.BakerySystem.REPOSITORY.BakeryRepository;
import AI_pro.BakerySystem.REPOSITORY.OrderRepository;
import AI_pro.BakerySystem.REPOSITORY.UserRepository;
import AI_pro.BakerySystem.SERVICES.RazorpayGatewayService;
import AI_pro.BakerySystem.SERVICES.DeliveryOtpService;
import AI_pro.BakerySystem.SERVICES.EmailOutboxService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {
    private static final Logger LOGGER = LoggerFactory.getLogger(AdminController.class);

    private static final Set<String> ORDER_STATUSES = Set.of(
            "PLACED", "CONFIRMED", "PREPARING", "READY", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"
    );

    private final BakeryRepository bakeryRepository;
    private final UserRepository userRepository;
    private final OrderRepository orderRepository;
    private final MongoTemplate mongoTemplate;
    private final RazorpayGatewayService razorpayGatewayService;
    private final DeliveryOtpService deliveryOtpService;
    private final EmailOutboxService emailOutboxService;

    @GetMapping("/summary")
    public AdminSummary summary() {
        List<OrderEntity> orders = orderRepository.findAll();
        List<OrderEntity> actualOrders = orders.stream().filter(order -> !isPaymentPending(order)).toList();
        long customers = accountGroups().values().stream()
                .map(accounts -> accounts.get(0))
                .filter(this::isCustomer)
                .count();
        double revenue = actualOrders.stream()
                .filter(order -> !"CANCELLED".equalsIgnoreCase(order.getStatus()))
                .filter(order -> !"RAZORPAY".equalsIgnoreCase(order.getPaymentMethod())
                        || "CAPTURED".equalsIgnoreCase(order.getPaymentStatus()))
                .mapToDouble(OrderEntity::getTotal)
                .sum();

        return new AdminSummary(
                bakeryRepository.count(),
                actualOrders.size(),
                customers,
                Math.round(revenue * 100.0) / 100.0,
                bakeryRepository.findAll().stream().filter(product -> product.getStock() <= 5).count()
        );
    }

    @GetMapping("/customers")
    public List<CustomerSummary> customers() {
        Map<String, List<OrderEntity>> ordersByCustomer = orderRepository.findAll().stream()
                .filter(order -> !isPaymentPending(order))
                .filter(order -> order.getCustomerId() != null)
                .collect(Collectors.groupingBy(OrderEntity::getCustomerId));

        return accountGroups().values().stream()
                .filter(accounts -> isCustomer(accounts.get(0)))
                .map(user -> {
                    UserEntity account = user.get(0);
                    List<OrderEntity> orders = user.stream()
                            .map(UserEntity::getId)
                            .filter(id -> id != null)
                            .flatMap(id -> ordersByCustomer.getOrDefault(id, List.of()).stream())
                            .toList();
                    Instant lastOrderAt = orders.stream()
                            .map(OrderEntity::getCreatedAt)
                            .filter(createdAt -> createdAt != null)
                            .max(Instant::compareTo)
                            .orElse(null);
                    return new CustomerSummary(
                            account.getId(), account.getName(), account.getEmail(), account.getProfilePicture(),
                            account.getAuthProvider(), account.getPhoneNumber(), account.isPhoneVerified(),
                            account.getCreatedAt(), orders.size(), lastOrderAt
                    );
                })
                .toList();
    }

    @DeleteMapping("/customers/{id}")
    @org.springframework.web.bind.annotation.ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteCustomer(@PathVariable String id, Authentication authentication) {
        UserEntity customer = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Customer not found"));
        List<UserEntity> duplicateRecords = customer.getEmail() == null || customer.getEmail().isBlank()
                ? List.of(customer)
                : userRepository.findAllByEmailIgnoreCase(customer.getEmail());
        if (duplicateRecords.stream().anyMatch(account -> "ADMIN".equals(SecurityRoles.normalize(account.getRole())))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Administrator accounts cannot be deleted here");
        }
        if (customer.getEmail() != null && customer.getEmail().equalsIgnoreCase(authentication.getName())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You cannot delete your own administrator account");
        }

        // Keep order totals and item snapshots for records, but remove the deleted customer's identity.
        List<String> customerIds = duplicateRecords.stream()
                .map(UserEntity::getId)
                .filter(accountId -> accountId != null)
                .toList();
        List<OrderEntity> customerOrders = orderRepository
                .findByCustomerIdInOrderByCreatedAtDesc(customerIds);
        for (OrderEntity order : customerOrders) {
            deliveryOtpService.clear(order);
            order.setCustomerId(null);
            order.setCustomerName("Deleted customer");
            order.setCustomerEmail(null);
            order.setCustomerPhone(null);
            order.setUpdatedAt(Instant.now());
            orderRepository.save(order);
        }
        userRepository.deleteAll(duplicateRecords);
    }

    @GetMapping("/orders")
    public List<OrderEntity> orders() {
        return orderRepository.findAll(Sort.by(Sort.Direction.DESC, "createdAt"));
    }

    @PatchMapping("/orders/{id}/status")
    public OrderEntity updateOrderStatus(
            @PathVariable String id,
            @RequestBody OrderStatusRequest request
    ) {
        String status = request == null || request.status() == null
                ? "" : request.status().trim().toUpperCase();
        if (!ORDER_STATUSES.contains(status)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unsupported order status");
        }

        OrderEntity order = orderRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));
        boolean wasCancelled = "CANCELLED".equalsIgnoreCase(order.getStatus());
        boolean willBeCancelled = "CANCELLED".equals(status);
        if (wasCancelled && willBeCancelled) return order;
        boolean isDelivered = "DELIVERED".equalsIgnoreCase(order.getStatus());
        if (isDelivered && "DELIVERED".equals(status)) return order;
        boolean wasOutForDelivery = "OUT_FOR_DELIVERY".equalsIgnoreCase(order.getStatus());
        if ("DELIVERED".equals(status) && !isDelivered) {
            if (!"OUT_FOR_DELIVERY".equalsIgnoreCase(order.getStatus())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "Move the order to Out for delivery before confirming delivery");
            }
            deliveryOtpService.verify(order, request.deliveryOtp());
        }
        boolean startingDelivery = "OUT_FOR_DELIVERY".equals(status)
                && !"OUT_FOR_DELIVERY".equalsIgnoreCase(order.getStatus());
        boolean unpaidRazorpayOrder = "RAZORPAY".equalsIgnoreCase(order.getPaymentMethod())
                && !"CAPTURED".equalsIgnoreCase(order.getPaymentStatus());
        if (unpaidRazorpayOrder && !"CANCELLED".equals(status)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "An unpaid Razorpay order cannot be marked as fulfilled");
        }
        if (unpaidRazorpayOrder) {
            if (!"PAYMENT_PENDING".equalsIgnoreCase(order.getStatus())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "Payment verification is already in progress for this order");
            }
            Query cancelPendingPayment = Query.query(Criteria.where("_id").is(order.getId())
                    .and("status").is("PAYMENT_PENDING"));
            Update cancelUpdate = new Update().set("status", "CANCELLED")
                    .set("paymentStatus", "ADMIN_CANCELLED").set("updatedAt", Instant.now());
            OrderEntity cancelled = mongoTemplate.findAndModify(cancelPendingPayment, cancelUpdate,
                    FindAndModifyOptions.options().returnNew(true), OrderEntity.class);
            if (cancelled == null) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "Payment verification changed this order. Refresh and try again.");
            }
            return cancelled;
        }
        List<StockChange> stockChanges = new ArrayList<>();
        try {
            if (!wasCancelled && willBeCancelled && !unpaidRazorpayOrder) {
                for (OrderEntity.OrderItem item : order.getItems()) {
                    changeStock(item.getProductId(), item.getQty());
                    stockChanges.add(new StockChange(item.getProductId(), item.getQty()));
                }
            } else if (wasCancelled && !willBeCancelled) {
                for (OrderEntity.OrderItem item : order.getItems()) {
                    reserveStock(item.getProductId(), item.getQty());
                    stockChanges.add(new StockChange(item.getProductId(), -item.getQty()));
                }
            }

            if (startingDelivery) deliveryOtpService.issue(order);
            order.setStatus(status);
            order.setUpdatedAt(Instant.now());
            OrderEntity saved = orderRepository.save(order);
            if ("DELIVERED".equals(status)) {
                deliveryOtpService.clear(order);
                queueDeliveryConfirmation(saved);
            } else if (willBeCancelled) {
                deliveryOtpService.clear(order);
            } else if (wasOutForDelivery && !"OUT_FOR_DELIVERY".equals(status)) {
                deliveryOtpService.clear(order);
            }
            if (!wasCancelled && willBeCancelled
                    && "RAZORPAY".equalsIgnoreCase(saved.getPaymentMethod())
                    && "CAPTURED".equalsIgnoreCase(saved.getPaymentStatus())
                    && saved.getRazorpayPaymentId() != null) {
                try {
                    razorpayGatewayService.refundPayment(saved.getRazorpayPaymentId(),
                            Math.round(saved.getTotal() * 100.0), saved.getOrderNumber());
                    saved.setPaymentStatus("REFUND_INITIATED");
                } catch (RuntimeException refundException) {
                    saved.setPaymentStatus("REFUND_REVIEW_REQUIRED");
                }
                saved.setUpdatedAt(Instant.now());
                saved = orderRepository.save(saved);
            }
            return saved;
        } catch (RuntimeException exception) {
            for (int index = stockChanges.size() - 1; index >= 0; index--) {
                StockChange change = stockChanges.get(index);
                changeStock(change.productId(), -change.quantityDelta());
            }
            throw exception;
        }
    }

    @PostMapping("/orders/{id}/delivery-otp/resend")
    public Map<String, String> resendDeliveryOtp(@PathVariable String id) {
        OrderEntity order = orderRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));
        if (!"OUT_FOR_DELIVERY".equalsIgnoreCase(order.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "The order is not out for delivery");
        }
        deliveryOtpService.issue(order);
        return Map.of("message", "A new delivery verification code was sent");
    }

    @PostMapping("/orders/{id}/delivery-confirmation/resend")
    public OrderEntity resendDeliveryConfirmation(@PathVariable String id) {
        OrderEntity order = orderRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));
        if (!"DELIVERED".equalsIgnoreCase(order.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "The order has not been confirmed as delivered");
        }
        if (order.isDeliveryConfirmationEmailSent()
                || "QUEUED".equalsIgnoreCase(order.getDeliveryConfirmationEmailStatus())
                || "PROCESSING".equalsIgnoreCase(order.getDeliveryConfirmationEmailStatus())) return order;
        queueDeliveryConfirmation(order);
        return orderRepository.findById(order.getId()).orElse(order);
    }

    @PostMapping("/orders/{id}/order-confirmation/resend")
    public OrderEntity resendOrderConfirmation(@PathVariable String id) {
        OrderEntity order = orderRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));
        if ("PAYMENT_PENDING".equalsIgnoreCase(order.getStatus())
                || "PAYMENT_VERIFYING".equalsIgnoreCase(order.getStatus())
                || "CANCELLED".equalsIgnoreCase(order.getStatus())
                || ("RAZORPAY".equalsIgnoreCase(order.getPaymentMethod())
                && !"CAPTURED".equalsIgnoreCase(order.getPaymentStatus()))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Only a confirmed, paid order can receive an order confirmation email");
        }
        if (order.isOrderConfirmationEmailSent()
                || "QUEUED".equalsIgnoreCase(order.getOrderConfirmationEmailStatus())
                || "PROCESSING".equalsIgnoreCase(order.getOrderConfirmationEmailStatus())) return order;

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
        } catch (RuntimeException queueError) {
            order.setOrderConfirmationEmailStatus("FAILED");
            order.setUpdatedAt(Instant.now());
            try {
                orderRepository.save(order);
            } catch (RuntimeException statusError) {
                LOGGER.warn("Could not save order email status for {}", order.getOrderNumber());
            }
            LOGGER.warn("Could not queue order confirmation for {}", order.getOrderNumber());
        }
        return orderRepository.findById(order.getId()).orElse(order);
    }

    private void queueDeliveryConfirmation(OrderEntity order) {
        try {
            order.setDeliveryConfirmationEmailSent(false);
            order.setDeliveryConfirmationEmailStatus("QUEUED");
            order.setUpdatedAt(Instant.now());
            orderRepository.save(order);
            var queuedMail = emailOutboxService.enqueueDeliveryConfirmation(order);
            if ("SENT".equals(queuedMail.getStatus())) {
                order.setDeliveryConfirmationEmailSent(true);
                order.setDeliveryConfirmationEmailStatus("SENT");
                order.setUpdatedAt(Instant.now());
                orderRepository.save(order);
            }
        } catch (RuntimeException emailQueueError) {
            // Delivery is complete; a mail queue outage must not roll back the OTP-verified handoff.
            order.setDeliveryConfirmationEmailSent(false);
            order.setDeliveryConfirmationEmailStatus("FAILED");
            order.setUpdatedAt(Instant.now());
            try {
                orderRepository.save(order);
            } catch (RuntimeException statusError) {
                LOGGER.warn("Could not save delivery email status for order {}", order.getOrderNumber());
            }
            LOGGER.warn("Could not queue delivery confirmation email for order {}", order.getOrderNumber());
        }
    }

    private void reserveStock(String productId, int quantity) {
        BakeryEntity updated = mongoTemplate.findAndModify(
                Query.query(Criteria.where("_id").is(productId).and("stock").gte(quantity)),
                new Update().inc("stock", -quantity),
                FindAndModifyOptions.options().returnNew(true),
                BakeryEntity.class
        );
        if (updated == null) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "The order cannot be reopened because a product no longer has enough stock"
            );
        }
    }

    private void changeStock(String productId, int quantity) {
        mongoTemplate.updateFirst(
                Query.query(Criteria.where("_id").is(productId)),
                new Update().inc("stock", quantity),
                BakeryEntity.class
        );
    }

    private record StockChange(String productId, int quantityDelta) { }

    private boolean isCustomer(UserEntity user) {
        return !"ADMIN".equals(SecurityRoles.normalize(user.getRole()));
    }

    private Map<String, List<UserEntity>> accountGroups() {
        return userRepository.findAll().stream()
                .sorted(UserRepository.preferredAccountOrderForDisplay())
                .collect(Collectors.groupingBy(this::accountKey, LinkedHashMap::new, Collectors.toList()));
    }

    private String accountKey(UserEntity user) {
        if (user.getEmail() == null || user.getEmail().isBlank()) {
            return "account:" + user.getId();
        }
        return "email:" + user.getEmail().trim().toLowerCase(Locale.ROOT);
    }

    private boolean isPaymentPending(OrderEntity order) {
        return "PAYMENT_PENDING".equalsIgnoreCase(order.getStatus())
                || "PAYMENT_VERIFYING".equalsIgnoreCase(order.getStatus());
    }

    public record AdminSummary(long totalItems, long totalOrders, long totalCustomers,
                               double totalRevenue, long lowStockItems) { }

    public record CustomerSummary(String id, String name, String email, String profilePicture,
                                  String authProvider, String phoneNumber, boolean phoneVerified,
                                  Instant createdAt, int orderCount,
                                  Instant lastOrderAt) { }
}
