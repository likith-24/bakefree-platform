package AI_pro.BakerySystem.SERVICES;

import AI_pro.BakerySystem.ENTITY.UserEntity;
import AI_pro.BakerySystem.REPOSITORY.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Locale;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final OtpService otpService;
    private final AdminAccountPolicy adminAccountPolicy;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            OtpService otpService,
            AdminAccountPolicy adminAccountPolicy
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.otpService = otpService;
        this.adminAccountPolicy = adminAccountPolicy;
    }

    public UserEntity registerUser(
            String name,
            String email,
            String password
    ) {

        String normalizedEmail = normalizeEmail(email);
        if (name == null || name.isBlank()) {
            throw new RuntimeException("Name is required");
        }
        if (password == null || password.length() < 8) {
            throw new RuntimeException("Password must be at least 8 characters");
        }

        var sameEmailAccounts = userRepository.findAllByEmailIgnoreCase(normalizedEmail);
        if (sameEmailAccounts.stream().anyMatch(UserEntity::isEmailVerified)) {
            throw new RuntimeException("Email is already registered");
        }
        UserEntity existingUser = sameEmailAccounts.stream()
                .sorted(UserRepository.preferredAccountOrderForDisplay())
                .findFirst()
                .orElse(null);

        if (existingUser != null) {
            if (existingUser.getGoogleId() != null) {
                throw new RuntimeException(
                        "This email is linked to Google. Continue with Google to access your account"
                );
            }

            existingUser.setName(name.trim());
            existingUser.setEmail(normalizedEmail);
            existingUser.setPassword(passwordEncoder.encode(password));
            existingUser.setAuthProvider("LOCAL");
            existingUser.setUpdatedAt(Instant.now());

            UserEntity savedUser = adminAccountPolicy.applyConfiguredRole(
                    userRepository.save(existingUser));

            otpService.sendVerificationOtp(normalizedEmail);

            return savedUser;
        }

        UserEntity user = new UserEntity();

        user.setName(name.trim());
        user.setEmail(normalizedEmail);
        user.setPassword(
                passwordEncoder.encode(password)
        );

        user.setProfilePicture(
                "/default-avatar.png"
        );

        user.setAuthProvider("LOCAL");
        user.setRole(adminAccountPolicy.isConfiguredAdministrator(normalizedEmail) ? "ADMIN" : "USER");

        user.setEmailVerified(false);
        user.setVerificationOtp(null);
        user.setVerificationOtpExpiry(null);
        user.setVerificationOtpAttempts(0);

        user.setCreatedAt(Instant.now());
        user.setUpdatedAt(Instant.now());

        UserEntity savedUser =
                userRepository.save(user);

        otpService.sendVerificationOtp(normalizedEmail);

        return savedUser;
    }

    public UserEntity loginUser(
            String email,
            String password
    ) {

        String normalizedEmail = normalizeEmail(email);
        if (password == null || password.isBlank()) {
            throw new RuntimeException("Password is required");
        }

        var matchingCredentials = userRepository.findAllByEmailIgnoreCase(normalizedEmail).stream()
                .filter(candidate -> candidate.getPassword() != null
                        && passwordEncoder.matches(password, candidate.getPassword()))
                .toList();
        if (matchingCredentials.isEmpty()) {
            throw new RuntimeException("Invalid email or password");
        }

        UserEntity user = matchingCredentials.stream()
                .filter(UserEntity::isEmailVerified)
                .sorted(UserRepository.preferredAccountOrderForDisplay())
                .findFirst()
                .orElse(matchingCredentials.get(0));

        if (!user.isEmailVerified()) {
            throw new RuntimeException(
                    "Please verify your email before logging in"
            );
        }

        return adminAccountPolicy.applyConfiguredRole(user);
    }

    public UserEntity createPassword(
            String email,
            String password,
            String confirmPassword
    ) {

        if (password == null ||
                password.length() < 8) {

            throw new RuntimeException(
                    "Password must be at least 8 characters"
            );
        }

        if (!password.equals(confirmPassword)) {
            throw new RuntimeException(
                    "Passwords do not match"
            );
        }

        UserEntity user =
                userRepository.findByEmailIgnoreCase(normalizeEmail(email))
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "User not found"
                                )
                        );

        if (user.getPassword() != null) {
            throw new RuntimeException(
                    "Password already exists"
            );
        }

        user.setPassword(
                passwordEncoder.encode(password)
        );

        user.setUpdatedAt(Instant.now());

        return adminAccountPolicy.applyConfiguredRole(userRepository.save(user));
    }

    public UserEntity getUserByEmail(String email) {

        UserEntity user = userRepository.findByEmailIgnoreCase(normalizeEmail(email))
                .orElseThrow(() ->
                        new RuntimeException(
                                "User not found"
                        )
                );
        return adminAccountPolicy.applyConfiguredRole(user);
    }

    public UserEntity applyConfiguredAdminRole(UserEntity user) {
        return adminAccountPolicy.applyConfiguredRole(user);
    }

    private String normalizeEmail(String email) {
        if (email == null || email.isBlank()) {
            throw new RuntimeException("Email is required");
        }
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
