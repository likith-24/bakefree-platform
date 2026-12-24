package AI_pro.BakerySystem.ENTITY;

import lombok.Data;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Data
@Document(collection = "otp_challenges")
public class OtpChallengeEntity {
    @Id
    private String id;
    private String purpose;
    private String subjectKey;
    private String destination;
    private String codeHash;
    private Instant createdAt;
    private Instant expiresAt;
    private Instant lastSentAt;
    private Instant rateWindowStartedAt;
    private int sendsInWindow;
    private int failedAttempts;
}