package AI_pro.BakerySystem.SERVICES;

import AI_pro.BakerySystem.ENTITY.OrderEntity;
import AI_pro.BakerySystem.REPOSITORY.OrderRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;

@Service
@RequiredArgsConstructor
public class PendingRazorpayOrderCleanup {

    private final OrderRepository orderRepository;
    private final MongoTemplate mongoTemplate;

    @Scheduled(fixedDelayString = "${razorpay.pending-order-cleanup-ms:300000}")
    public void expireAbandonedPaymentOrders() {
        Instant now = Instant.now();
        Instant cutoff = now.minus(Duration.ofHours(24));
        for (OrderEntity order : orderRepository
                .findByStatusAndCreatedAtBeforeOrderByCreatedAtAsc("PAYMENT_PENDING", cutoff)) {
            Query stillPending = Query.query(Criteria.where("_id").is(order.getId())
                    .and("status").is("PAYMENT_PENDING"));
            Update expire = new Update().set("status", "CANCELLED")
                    .set("paymentStatus", "PAYMENT_EXPIRED").set("updatedAt", now);
            mongoTemplate.findAndModify(stillPending, expire,
                    FindAndModifyOptions.options().returnNew(true), OrderEntity.class);
        }
    }
}
