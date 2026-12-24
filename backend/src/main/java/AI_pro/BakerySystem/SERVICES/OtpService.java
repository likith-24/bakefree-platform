package AI_pro.BakerySystem.SERVICES;

import AI_pro.BakerySystem.ENTITY.UserEntity;
import AI_pro.BakerySystem.REPOSITORY.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.Locale;

@Service
public class OtpService {

    private final UserRepository userRepository;
    private final EmailService emailService;
    private final PasswordEncoder passwordEncoder;
    private final SecureRandom secureRandom = new SecureRandom();

    private static final int OTP_EXPIRY_MINUTES = 10;
    private static final int MAX_ATTEMPTS = 5;

    public OtpService(
            UserRepository userRepository,
            EmailService emailService,
            PasswordEncoder passwordEncoder
    ) {
        this.userRepository = userRepository;
        this.emailService = emailService;
        this.passwordEncoder = passwordEncoder;
    }

    public void sendVerificationOtp(String email) {

        UserEntity user = userRepository.findByEmailIgnoreCase(normalizeEmail(email))
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (user.isEmailVerified()) {
            throw new RuntimeException("Email is already verified");
        }

        String otp = generateOtp();

        user.setVerificationOtp(passwordEncoder.encode(otp));
        user.setVerificationOtpExpiry(
                Instant.now().plusSeconds(OTP_EXPIRY_MINUTES * 60L)
        );
        user.setVerificationOtpAttempts(0);
        user.setUpdatedAt(Instant.now());

        userRepository.save(user);

        emailService.sendOtp(user.getEmail(), otp, "VERIFY_EMAIL");
    }

    public void verifyEmail(String email, String otp) {

        UserEntity user = userRepository.findByEmailIgnoreCase(normalizeEmail(email))
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (user.isEmailVerified()) {
            throw new RuntimeException("Email is already verified");
        }

        if (user.getVerificationOtp() == null
                || user.getVerificationOtpExpiry() == null) {
            throw new RuntimeException("No verification OTP found");
        }

        if (user.getVerificationOtpAttempts() >= MAX_ATTEMPTS) {
            throw new RuntimeException(
                    "Too many incorrect attempts. Please request a new OTP."
            );
        }

        if (!Instant.now().isBefore(user.getVerificationOtpExpiry())) {
            user.setVerificationOtp(null);
            user.setVerificationOtpExpiry(null);
            user.setVerificationOtpAttempts(0);
            user.setUpdatedAt(Instant.now());

            userRepository.save(user);

            throw new RuntimeException(
                    "OTP has expired. Please request a new OTP."
            );
        }

        if (otp == null || !matchesOtp(otp.trim(), user.getVerificationOtp())) {
            user.setVerificationOtpAttempts(
                    user.getVerificationOtpAttempts() + 1
            );
            user.setUpdatedAt(Instant.now());
            userRepository.save(user);

            throw new RuntimeException("Invalid OTP");
        }

        user.setEmailVerified(true);
        user.setVerificationOtp(null);
        user.setVerificationOtpExpiry(null);
        user.setVerificationOtpAttempts(0);
        user.setUpdatedAt(Instant.now());

        userRepository.save(user);
    }

    public void sendPasswordResetOtp(String email) {

        String normalizedEmail = normalizeEmail(email);

        UserEntity user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElse(null);

        if (user == null || !user.isEmailVerified()) {
            return;
        }

        String otp = generateOtp();

        user.setResetPasswordOtp(passwordEncoder.encode(otp));
        user.setResetPasswordOtpExpiry(
                Instant.now().plusSeconds(OTP_EXPIRY_MINUTES * 60L)
        );
        user.setResetPasswordOtpAttempts(0);
        user.setUpdatedAt(Instant.now());

        userRepository.save(user);

        emailService.sendOtp(
                user.getEmail(),
                otp,
                "RESET_PASSWORD"
        );
    }

    public void resetPassword(
            String email,
            String otp,
            String newPassword,
            String confirmPassword,
            PasswordEncoder passwordEncoder
    ) {

        if (email == null || email.isBlank()
                || otp == null || otp.isBlank()) {
            throw new RuntimeException("Email and OTP are required");
        }

        if (newPassword == null || newPassword.length() < 8) {
            throw new RuntimeException(
                    "Password must be at least 8 characters"
            );
        }

        if (!newPassword.equals(confirmPassword)) {
            throw new RuntimeException("Passwords do not match");
        }

        UserEntity user = userRepository.findByEmailIgnoreCase(normalizeEmail(email))
                .orElseThrow(() ->
                        new RuntimeException("Invalid or expired OTP"));

        if (!user.isEmailVerified()) {
            throw new RuntimeException(
                    "Email must be verified before resetting the password"
            );
        }

        if (user.getResetPasswordOtp() == null
                || user.getResetPasswordOtpExpiry() == null) {
            throw new RuntimeException("Invalid or expired OTP");
        }

        if (user.getResetPasswordOtpAttempts() >= MAX_ATTEMPTS) {
            throw new RuntimeException(
                    "Too many incorrect attempts. Request a new OTP."
            );
        }

        if (!Instant.now().isBefore(user.getResetPasswordOtpExpiry())) {
            clearResetOtp(user);
            user.setUpdatedAt(Instant.now());
            userRepository.save(user);

            throw new RuntimeException(
                    "OTP has expired. Please request a new OTP."
            );
        }

        if (!matchesOtp(otp.trim(), user.getResetPasswordOtp())) {
            user.setResetPasswordOtpAttempts(
                    user.getResetPasswordOtpAttempts() + 1
            );
            user.setUpdatedAt(Instant.now());
            userRepository.save(user);

            throw new RuntimeException("Invalid OTP");
        }

        user.setPassword(passwordEncoder.encode(newPassword));

        clearResetOtp(user);
        user.setUpdatedAt(Instant.now());

        userRepository.save(user);
    }

    private void clearResetOtp(UserEntity user) {
        user.setResetPasswordOtp(null);
        user.setResetPasswordOtpExpiry(null);
        user.setResetPasswordOtpAttempts(0);
    }

    private String normalizeEmail(String email) {
        if (email == null || email.isBlank()) {
            throw new RuntimeException("Email is required");
        }

        return email.trim().toLowerCase(Locale.ROOT);
    }

    private String generateOtp() {
        return String.format(
                "%06d",
                secureRandom.nextInt(1_000_000)
        );
    }

    private boolean matchesOtp(String submitted, String stored) {
        if (stored == null) return false;
        // Accept OTPs created before the hash migration until their original expiry.
        return stored.startsWith("$2")
                ? passwordEncoder.matches(submitted, stored)
                : stored.equals(submitted);
    }
}
