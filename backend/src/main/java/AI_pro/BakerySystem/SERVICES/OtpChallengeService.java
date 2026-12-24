package AI_pro.BakerySystem.SERVICES;

import AI_pro.BakerySystem.ENTITY.OtpChallengeEntity;
import AI_pro.BakerySystem.REPOSITORY.OtpChallengeRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Locale;
import java.util.UUID;
import java.util.function.Consumer;

@Service
public class OtpChallengeService {
    private static final int MAX_ATTEMPTS = 5;
    private static final int MAX_SENDS_PER_HOUR = 5;
    private static final Duration RESEND_COOLDOWN = Duration.ofSeconds(45);
    private static final Duration SEND_WINDOW = Duration.ofHours(1);
    private static final String NON_EXPIRING_PURPOSE = "DELIVERY_CONFIRMATION";

    private final OtpChallengeRepository repository;
    private final PasswordEncoder passwordEncoder;
    private final SecureRandom random = new SecureRandom();

    public OtpChallengeService(
            OtpChallengeRepository repository,
            PasswordEncoder passwordEncoder
    ) {
        this.repository = repository;
        this.passwordEncoder = passwordEncoder;
    }

    public static String normalizeIndianMobile(String input) {
        if (input == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a valid Indian mobile number");
        }
        String value = input.trim().replaceAll("[\\s()-]", "");
        if (value.startsWith("+91")) value = value.substring(3);
        else if (value.startsWith("91") && value.length() == 12) value = value.substring(2);
        if (!value.matches("[6-9][0-9]{9}")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Enter a 10-digit Indian mobile number starting with 6–9");
        }
        return "+91" + value;
    }

    public void issue(
            String purpose,
            String subjectKey,
            String destination,
            Duration ttl,
            Consumer<String> delivery
    ) {
        if (purpose == null || purpose.isBlank() || subjectKey == null || subjectKey.isBlank()
                || destination == null || destination.isBlank() || delivery == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "OTP delivery details are incomplete");
        }

        Instant now = Instant.now();
        OtpChallengeEntity challenge = repository
                .findFirstByPurposeAndSubjectKeyOrderByCreatedAtDesc(purpose, subjectKey)
                .orElseGet(() -> {
                    OtpChallengeEntity created = new OtpChallengeEntity();
                    created.setId(UUID.randomUUID().toString());
                    created.setPurpose(purpose);
                    created.setSubjectKey(subjectKey);
                    created.setCreatedAt(now);
                    return created;
                });

        Instant previousSend = challenge.getLastSentAt();
        if (previousSend != null && previousSend.plus(RESEND_COOLDOWN).isAfter(now)) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "Please wait before requesting another code");
        }

        Instant windowStart = challenge.getRateWindowStartedAt();
        int sendCount = challenge.getSendsInWindow();
        if (windowStart == null || !now.isBefore(windowStart.plus(SEND_WINDOW))) {
            windowStart = now;
            sendCount = 0;
        }
        if (sendCount >= MAX_SENDS_PER_HOUR) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "Too many codes requested. Try again later");
        }

        String code = String.format(Locale.ROOT, "%06d", random.nextInt(1_000_000));
        challenge.setDestination(destination);
        challenge.setCodeHash(passwordEncoder.encode(code));
        challenge.setCreatedAt(now);
        challenge.setExpiresAt(ttl == null ? null : now.plus(ttl));
        challenge.setLastSentAt(now);
        challenge.setRateWindowStartedAt(windowStart);
        challenge.setSendsInWindow(sendCount + 1);
        challenge.setFailedAttempts(0);
        repository.save(challenge);

        try {
            delivery.accept(code);
        } catch (RuntimeException exception) {
            repository.delete(challenge);
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Could not send the verification code. Please try again later", exception);
        }
    }

    public OtpChallengeEntity verify(String purpose, String subjectKey, String submittedCode) {
        if (submittedCode == null || !submittedCode.matches("[0-9]{6}")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter the 6-digit code");
        }

        OtpChallengeEntity challenge = repository
                .findFirstByPurposeAndSubjectKeyOrderByCreatedAtDesc(purpose, subjectKey)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED,
                        "The code is invalid or expired"));

        Instant now = Instant.now();
        if (!NON_EXPIRING_PURPOSE.equals(purpose)
                && challenge.getExpiresAt() != null && !now.isBefore(challenge.getExpiresAt())) {
            repository.delete(challenge);
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "The code is invalid or expired");
        }
        if (challenge.getFailedAttempts() >= MAX_ATTEMPTS) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "Too many incorrect codes. Request a new code later");
        }
        if (challenge.getCodeHash() == null || !passwordEncoder.matches(submittedCode, challenge.getCodeHash())) {
            challenge.setFailedAttempts(challenge.getFailedAttempts() + 1);
            repository.save(challenge);
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "The code is invalid or expired");
        }

        repository.delete(challenge);
        return challenge;
    }

    public void delete(String purpose, String subjectKey) {
        repository.findFirstByPurposeAndSubjectKeyOrderByCreatedAtDesc(purpose, subjectKey)
                .ifPresent(repository::delete);
    }
}
