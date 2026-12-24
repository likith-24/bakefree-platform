package AI_pro.BakerySystem.SERVICES;

import AI_pro.BakerySystem.CONFIG.SecurityRoles;
import AI_pro.BakerySystem.ENTITY.UserEntity;
import AI_pro.BakerySystem.REPOSITORY.UserRepository;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserService;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserRequest;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;

@Service
public class CustomOAuth2UserService extends OidcUserService {

    private final UserRepository userRepository;
    private final AdminAccountPolicy adminAccountPolicy;

    public CustomOAuth2UserService(UserRepository userRepository, AdminAccountPolicy adminAccountPolicy) {
        this.userRepository = userRepository;
        this.adminAccountPolicy = adminAccountPolicy;
    }

    @Override
    public OidcUser loadUser(OidcUserRequest userRequest)
            throws OAuth2AuthenticationException {

        OidcUser oidcUser = super.loadUser(userRequest);

        String googleId = oidcUser.getAttribute("sub");
        String name = oidcUser.getAttribute("name");
        String emailClaim = oidcUser.getAttribute("email");
        Boolean emailVerified = oidcUser.getAttribute("email_verified");
        String picture = oidcUser.getAttribute("picture");

        if (googleId == null || emailClaim == null || !Boolean.TRUE.equals(emailVerified)) {
            throw new OAuth2AuthenticationException(
                    "Google must provide a verified email address to sign in."
            );
        }
        String email = emailClaim.trim().toLowerCase(Locale.ROOT);

        if (name == null || name.isBlank()) {
            String givenName = oidcUser.getAttribute("given_name");
            String familyName = oidcUser.getAttribute("family_name");
            if (givenName != null && !givenName.isBlank()) {
                name = (familyName != null && !familyName.isBlank())
                        ? (givenName.trim() + " " + familyName.trim())
                        : givenName.trim();
            } else if (email.contains("@")) {
                name = email.substring(0, email.indexOf('@'));
            } else {
                name = "Customer";
            }
        }

        UserEntity user = userRepository.findByGoogleId(googleId).orElse(null);
        var sameEmailAccounts = userRepository.findAllByEmailIgnoreCase(email);
        if (user != null) {
            String googleAccountId = user.getId();
            boolean emailChanged = user.getEmail() == null
                    || !user.getEmail().trim().equalsIgnoreCase(email);
            boolean emailBelongsToDifferentRecord = sameEmailAccounts.stream()
                    .anyMatch(account -> !account.getId().equals(googleAccountId));
            if (emailChanged && emailBelongsToDifferentRecord) {
                throw new OAuth2AuthenticationException(
                        "This Google email is already linked to another BakeFree account. Contact support to resolve the duplicate account."
                );
            }
        } else {
            user = sameEmailAccounts.stream()
                    .filter(account -> account.getGoogleId() == null
                            || account.getGoogleId().equals(googleId))
                    .sorted(UserRepository.preferredAccountOrderForDisplay())
                    .findFirst()
                    .orElse(null);
            if (user == null && !sameEmailAccounts.isEmpty()) {
                throw new OAuth2AuthenticationException(
                        "This email is linked to a different Google account. Contact support to resolve the duplicate account."
                );
            }
        }

        Instant now = Instant.now();

        if (user == null) {
            user = new UserEntity();

            user.setGoogleId(googleId);
            user.setName(name);
            user.setEmail(email);
            user.setPassword(null);
            user.setAuthProvider("GOOGLE");
            user.setRole(adminAccountPolicy.isConfiguredAdministrator(email) ? "ADMIN" : "USER");
            user.setEmailVerified(true);
            user.setCreatedAt(now);
        } else {
            if (user.getGoogleId() == null) {
                user.setGoogleId(googleId);
            }

            // Update profile information without changing the stored role.
            if (name != null && !name.isBlank()) {
                user.setName(name);
            }

            user.setAuthProvider("GOOGLE");
            user.setEmailVerified(true);
        }
        user.setEmail(email);

        if (picture != null && !picture.isBlank()) {
            user.setProfilePicture(picture);
        } else if (user.getProfilePicture() == null
                || user.getProfilePicture().isBlank()) {
            user.setProfilePicture("/default-avatar.png");
        }

        user.setUpdatedAt(now);
        user = userRepository.save(user);

        user = adminAccountPolicy.applyConfiguredRole(user);
        String role = SecurityRoles.normalize(user.getRole());

        Set<GrantedAuthority> authorities =
                new HashSet<>(oidcUser.getAuthorities());

        authorities.add(
                new SimpleGrantedAuthority(
                        SecurityRoles.authority(role)
                )
        );

        return new DefaultOidcUser(
                authorities,
                oidcUser.getIdToken(),
                oidcUser.getUserInfo()
        );
    }
}
