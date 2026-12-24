package AI_pro.BakerySystem.SERVICES;

import AI_pro.BakerySystem.CONFIG.SecurityRoles;
import AI_pro.BakerySystem.ENTITY.UserEntity;
import AI_pro.BakerySystem.REPOSITORY.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Arrays;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;

/** Promotes only explicitly configured administrator email addresses. */
@Service
public class AdminAccountPolicy {
    private final UserRepository userRepository;
    private final Set<String> administratorEmails;

    public AdminAccountPolicy(
            UserRepository userRepository,
            @Value("${app.security.admin-emails:}") String configuredEmails) {
        this.userRepository = userRepository;
        this.administratorEmails = Arrays.stream(configuredEmails.split(","))
                .map(String::trim)
                .filter(email -> !email.isEmpty())
                .map(email -> email.toLowerCase(Locale.ROOT))
                .collect(Collectors.toUnmodifiableSet());
    }

    public boolean isConfiguredAdministrator(String email) {
        return email != null
                && administratorEmails.contains(email.trim().toLowerCase(Locale.ROOT));
    }

    public UserEntity applyConfiguredRole(UserEntity user) {
        String normalizedRole = SecurityRoles.normalize(user.getRole());
        String requiredRole = isConfiguredAdministrator(user.getEmail())
                ? "ADMIN"
                : normalizedRole;
        if (!requiredRole.equals(user.getRole())) {
            user.setRole(requiredRole);
            user.setUpdatedAt(Instant.now());
            return userRepository.save(user);
        }
        return user;
    }
}
