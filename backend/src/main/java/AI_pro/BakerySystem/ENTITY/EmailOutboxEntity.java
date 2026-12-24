package AI_pro.BakerySystem.ENTITY;

import lombok.Data;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Data
@Document(collection = "email_outbox")
public class EmailOutboxEntity {
    @Id
    private String id;
    private String dedupeKey;
    private String orderId;
    private String kind;
    private String status;
    private int attempts;
    private Instant createdAt;
    private Instant updatedAt;
    private Instant nextAttemptAt;
    private String lastError;
}
