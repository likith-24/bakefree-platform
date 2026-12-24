package AI_pro.BakerySystem.SERVICES;

import AI_pro.BakerySystem.ENTITY.EmailOutboxEntity;
import AI_pro.BakerySystem.ENTITY.OrderEntity;
import AI_pro.BakerySystem.REPOSITORY.EmailOutboxRepository;
import AI_pro.BakerySystem.REPOSITORY.OrderRepository;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.index.Index;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class EmailOutboxService {
    private static final Logger LOGGER = LoggerFactory.getLogger(EmailOutboxService.class);
    private static final String DELIVERY_CONFIRMATION = "DELIVERY_CONFIRMATION";
    private static final String ORDER_CONFIRMATION = "ORDER_CONFIRMATION";
    private static final int MAX_ATTEMPTS = 5;

    private final MongoTemplate mongoTemplate;
    private final EmailOutboxRepository outboxRepository;
    private final OrderRepository orderRepository;
    private final EmailService emailService;

    @PostConstruct
    void ensureIndexes() {
        mongoTemplate.indexOps(EmailOutboxEntity.class)
                .ensureIndex(new Index().on("dedupeKey", Sort.Direction.ASC).unique());
        mongoTemplate.indexOps(EmailOutboxEntity.class)
                .ensureIndex(new Index().on("status", Sort.Direction.ASC)
                        .on("nextAttemptAt", Sort.Direction.ASC).on("createdAt", Sort.Direction.ASC));
    }

    public EmailOutboxEntity enqueueDeliveryConfirmation(OrderEntity order) {
        return enqueue(order, DELIVERY_CONFIRMATION);
    }

    public EmailOutboxEntity enqueueOrderConfirmation(OrderEntity order) {
        return enqueue(order, ORDER_CONFIRMATION);
    }

    private EmailOutboxEntity enqueue(OrderEntity order, String kind) {
        String dedupeKey = kind.toLowerCase(java.util.Locale.ROOT) + ":" + order.getId();
        EmailOutboxEntity existing = outboxRepository.findByDedupeKey(dedupeKey).orElse(null);
        if (existing != null) {
            if ("SENT".equals(existing.getStatus()) || "QUEUED".equals(existing.getStatus())
                    || "PROCESSING".equals(existing.getStatus())) return existing;
            existing.setStatus("QUEUED");
            existing.setAttempts(0);
            existing.setLastError(null);
            existing.setNextAttemptAt(Instant.now());
            existing.setUpdatedAt(Instant.now());
            return outboxRepository.save(existing);
        }

        Instant now = Instant.now();
        EmailOutboxEntity mail = new EmailOutboxEntity();
        mail.setId(UUID.randomUUID().toString());
        mail.setDedupeKey(dedupeKey);
        mail.setOrderId(order.getId());
        mail.setKind(kind);
        mail.setStatus("QUEUED");
        mail.setCreatedAt(now);
        mail.setUpdatedAt(now);
        mail.setNextAttemptAt(now);
        try {
            return outboxRepository.save(mail);
        } catch (DuplicateKeyException concurrentEnqueue) {
            return outboxRepository.findByDedupeKey(dedupeKey).orElseThrow(() -> concurrentEnqueue);
        }
    }

    @Scheduled(fixedDelayString = "${email.outbox-poll-ms:750}")
    public void deliverNext() {
        Instant now = Instant.now();
        Query dueMail = Query.query(new Criteria().andOperator(
                Criteria.where("status").is("QUEUED"),
                new Criteria().orOperator(
                        Criteria.where("nextAttemptAt").lte(now),
                        Criteria.where("nextAttemptAt").exists(false),
                        Criteria.where("nextAttemptAt").is(null)
                )
        )).with(Sort.by(Sort.Direction.ASC, "createdAt"));
        Update claim = new Update().set("status", "PROCESSING").set("updatedAt", now).inc("attempts", 1);
        EmailOutboxEntity mail = mongoTemplate.findAndModify(dueMail, claim,
                FindAndModifyOptions.options().returnNew(true), EmailOutboxEntity.class);
        if (mail == null) return;

        try {
            OrderEntity order = orderRepository.findById(mail.getOrderId())
                    .orElseThrow(() -> new IllegalStateException("order no longer exists"));
            if (order.getCustomerEmail() == null || order.getCustomerEmail().isBlank()) {
                throw new IllegalStateException("customer email is unavailable");
            }
            if (DELIVERY_CONFIRMATION.equals(mail.getKind())) {
                emailService.sendDeliveryConfirmation(order.getCustomerEmail(), order);
            } else if (ORDER_CONFIRMATION.equals(mail.getKind())) {
                emailService.sendOrderPlacedConfirmation(order.getCustomerEmail(), order);
            } else {
                throw new IllegalStateException("unsupported email type");
            }

            Instant sentAt = Instant.now();
            mongoTemplate.updateFirst(Query.query(Criteria.where("_id").is(mail.getId())
                            .and("status").is("PROCESSING")),
                    new Update().set("status", "SENT").set("updatedAt", sentAt)
                            .set("lastError", null), EmailOutboxEntity.class);
            Update orderSent = new Update().set("updatedAt", sentAt);
            if (DELIVERY_CONFIRMATION.equals(mail.getKind())) {
                orderSent.set("deliveryConfirmationEmailSent", true)
                        .set("deliveryConfirmationEmailStatus", "SENT");
            } else {
                orderSent.set("orderConfirmationEmailSent", true)
                        .set("orderConfirmationEmailStatus", "SENT");
            }
            mongoTemplate.updateFirst(Query.query(Criteria.where("_id").is(order.getId())), orderSent, OrderEntity.class);
        } catch (RuntimeException failure) {
            boolean exhausted = mail.getAttempts() >= MAX_ATTEMPTS;
            long delayMinutes = Math.min(15, 1L << Math.min(mail.getAttempts(), 4));
            Instant retryAt = exhausted ? null : Instant.now().plus(delayMinutes, ChronoUnit.MINUTES);
            String nextStatus = exhausted ? "FAILED" : "QUEUED";
            mongoTemplate.updateFirst(Query.query(Criteria.where("_id").is(mail.getId())
                            .and("status").is("PROCESSING")),
                    new Update().set("status", nextStatus).set("nextAttemptAt", retryAt)
                            .set("updatedAt", Instant.now())
                            .set("lastError", failure.getClass().getSimpleName()), EmailOutboxEntity.class);
            Update orderFailed = new Update().set("updatedAt", Instant.now());
            if (DELIVERY_CONFIRMATION.equals(mail.getKind())) {
                orderFailed.set("deliveryConfirmationEmailSent", false)
                        .set("deliveryConfirmationEmailStatus", nextStatus);
            } else {
                orderFailed.set("orderConfirmationEmailSent", false)
                        .set("orderConfirmationEmailStatus", nextStatus);
            }
            mongoTemplate.updateFirst(Query.query(Criteria.where("_id").is(mail.getOrderId())), orderFailed, OrderEntity.class);
            LOGGER.warn("Delivery confirmation email for order {} {} after attempt {}",
                    mail.getOrderId(), exhausted ? "failed" : "will retry", mail.getAttempts());
        }
    }

    @Scheduled(fixedDelayString = "${email.outbox-recovery-ms:60000}")
    public void recoverStaleClaims() {
        Instant staleBefore = Instant.now().minus(2, ChronoUnit.MINUTES);
        mongoTemplate.updateMulti(Query.query(Criteria.where("status").is("PROCESSING")
                        .and("updatedAt").lt(staleBefore)),
                new Update().set("status", "QUEUED").set("nextAttemptAt", Instant.now())
                        .set("updatedAt", Instant.now()).set("lastError", "Recovered after interrupted send"),
                EmailOutboxEntity.class);
    }
}
