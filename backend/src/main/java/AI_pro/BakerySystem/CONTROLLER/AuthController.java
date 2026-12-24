package AI_pro.BakerySystem.CONTROLLER;

import AI_pro.BakerySystem.DTO.CreatePasswordRequest;
import AI_pro.BakerySystem.DTO.LoginRequest;
import AI_pro.BakerySystem.DTO.RegisterRequest;
import AI_pro.BakerySystem.DTO.ResetPasswordRequest;
import AI_pro.BakerySystem.DTO.VerifyEmailRequest;
import AI_pro.BakerySystem.ENTITY.UserEntity;
import AI_pro.BakerySystem.CONFIG.SecurityRoles;
import AI_pro.BakerySystem.REPOSITORY.UserRepository;
import AI_pro.BakerySystem.SERVICES.AuthService;
import AI_pro.BakerySystem.SERVICES.OtpService;
import AI_pro.BakerySystem.SERVICES.OtpChallengeService;
import AI_pro.BakerySystem.SERVICES.AwsSmsService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfToken;

import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.time.Duration;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserRepository userRepository;
    private final AuthService authService;
    private final OtpService otpService;
    private final SecurityContextRepository securityContextRepository;
    private final PasswordEncoder passwordEncoder;
    private final OtpChallengeService otpChallenges;
    private final AwsSmsService smsService;

    public AuthController(
            UserRepository userRepository,
            AuthService authService,
            OtpService otpService,
            SecurityContextRepository securityContextRepository,
            PasswordEncoder passwordEncoder,
            OtpChallengeService otpChallenges,
            AwsSmsService smsService) {

        this.userRepository = userRepository;
        this.authService = authService;
        this.otpService = otpService;
        this.securityContextRepository = securityContextRepository;
        this.passwordEncoder = passwordEncoder;
        this.otpChallenges = otpChallenges;
        this.smsService = smsService;
    }

    @PostMapping("/create-password")
    public ResponseEntity<?> createPassword(
            @RequestBody CreatePasswordRequest request) {

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null || !authentication.isAuthenticated()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Not authenticated"));
        }

        Object principal = authentication.getPrincipal();
        String email = null;

        if (principal instanceof OAuth2User oauth2User) {
            email = oauth2User.getAttribute("email");
        }

        if (email == null && principal instanceof String principalEmail) {
            email = principalEmail;
        }

        if (email == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Unable to identify user"));
        }

        try {
            UserEntity user = authService.createPassword(
                    email,
                    request.getPassword(),
                    request.getConfirmPassword()
            );

            return ResponseEntity.ok(createUserResponse(user));

        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", errorMessage(e, "Unable to create password")));
        }
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(
            @RequestBody RegisterRequest request) {

        try {
            UserEntity user = authService.registerUser(
                    request.getName(),
                    request.getEmail(),
                    request.getPassword()
            );

            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(Map.of(
                            "message", "Registration successful",
                            "id", user.getId(),
                            "name", user.getName(),
                            "email", user.getEmail(),
                            "profilePicture", user.getProfilePicture() != null
                                    ? user.getProfilePicture() : "/default-avatar.png",
                            "role", user.getRole() != null
                                    ? user.getRole() : "USER",
                            "authProvider", user.getAuthProvider(),
                            "emailVerified", user.isEmailVerified()
                    ));

        } catch (DataAccessException e) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(Map.of("message", "Account could not be saved because the database is unavailable. Start MongoDB and try again."));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", errorMessage(e, "Registration failed")));
        }
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(
            @RequestBody LoginRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse) {

        try {
            UserEntity user = authService.loginUser(
                    request.getEmail(),
                    request.getPassword()
            );

            String role = SecurityRoles.normalize(user.getRole());

            UsernamePasswordAuthenticationToken authentication =
                    new UsernamePasswordAuthenticationToken(
                            user.getEmail(),
                            null,
                            List.of(new SimpleGrantedAuthority(SecurityRoles.authority(role)))
                    );

            SecurityContext context =
                    SecurityContextHolder.createEmptyContext();

            context.setAuthentication(authentication);
            SecurityContextHolder.setContext(context);

            securityContextRepository.saveContext(
                    context,
                    httpRequest,
                    httpResponse
            );

            return ResponseEntity.ok(createUserResponse(user));

        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", errorMessage(e, "Login failed")));
        }
    }

    @GetMapping("/csrf")
    public Map<String, String> csrfToken(CsrfToken csrfToken) {
        return Map.of("token", csrfToken.getToken());
    }

    @GetMapping("/phone/availability")
    public Map<String, Boolean> phoneLoginAvailability() {
        return Map.of("smsOtpEnabled", smsService.isEnabled());
    }

    @PostMapping("/phone/verification/request")
    public ResponseEntity<?> requestPhoneVerification(@RequestBody Map<String, String> body,
                                                      Authentication authentication) {
        UserEntity user = authenticatedUser(authentication);
        String phone = OtpChallengeService.normalizeIndianMobile(body.get("phoneNumber"));
        UserEntity owner = userRepository.findByPhoneNumber(phone).orElse(null);
        if (owner != null && !owner.getId().equals(user.getId())) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", "That phone number is linked to another account"));
        }
        otpChallenges.issue("PHONE_VERIFY", user.getId(), phone, Duration.ofMinutes(5),
                code -> smsService.sendOtp(phone, code));
        return ResponseEntity.ok(Map.of("message", "Verification code sent"));
    }

    @PostMapping("/phone/verification/confirm")
    public ResponseEntity<?> confirmPhoneVerification(@RequestBody Map<String, String> body,
                                                       Authentication authentication) {
        UserEntity user = authenticatedUser(authentication);
        String phone = OtpChallengeService.normalizeIndianMobile(body.get("phoneNumber"));
        UserEntity owner = userRepository.findByPhoneNumber(phone).orElse(null);
        if (owner != null && !owner.getId().equals(user.getId())) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", "That phone number is linked to another account"));
        }
        var challenge = otpChallenges.verify("PHONE_VERIFY", user.getId(), body.get("otp"));
        if (!phone.equals(challenge.getDestination())) {
            return ResponseEntity.badRequest().body(Map.of("message", "Request a new code for this phone number"));
        }
        user.setPhoneNumber(phone);
        user.setPhoneVerified(true);
        user.setUpdatedAt(java.time.Instant.now());
        userRepository.save(user);
        return ResponseEntity.ok(createUserResponse(user));
    }

    @PostMapping("/phone/login/request")
    public ResponseEntity<?> requestPhoneLogin(@RequestBody Map<String, String> body) {
        String phone = OtpChallengeService.normalizeIndianMobile(body.get("phoneNumber"));
        UserEntity user = userRepository.findByPhoneNumber(phone)
                .filter(UserEntity::isPhoneVerified)
                .orElse(null);
        if (user != null && smsService.isEnabled()) {
            otpChallenges.issue("PHONE_LOGIN", phone, phone, Duration.ofMinutes(5),
                    code -> smsService.sendOtp(phone, code));
        }
        return ResponseEntity.ok(Map.of("message", "If this number has a verified account, a code has been sent"));
    }

    @PostMapping("/phone/login/verify")
    public ResponseEntity<?> verifyPhoneLogin(@RequestBody Map<String, String> body,
                                              HttpServletRequest httpRequest,
                                              HttpServletResponse httpResponse) {
        String phone = OtpChallengeService.normalizeIndianMobile(body.get("phoneNumber"));
        otpChallenges.verify("PHONE_LOGIN", phone, body.get("otp"));
        UserEntity user = userRepository.findByPhoneNumber(phone)
                .filter(UserEntity::isPhoneVerified)
                .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "The code is invalid or expired"));
        user = authService.applyConfiguredAdminRole(user);
        String role = SecurityRoles.normalize(user.getRole());
        UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                user.getEmail(), null, List.of(new SimpleGrantedAuthority(SecurityRoles.authority(role))));
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        securityContextRepository.saveContext(context, httpRequest, httpResponse);
        return ResponseEntity.ok(createUserResponse(user));
    }

    @GetMapping("/me")
    public ResponseEntity<?> getCurrentUser(
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse) {

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null || !authentication.isAuthenticated()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Not authenticated"));
        }

        Object principal = authentication.getPrincipal();
        UserEntity user = null;

        if (principal instanceof OAuth2User oauth2User) {
            String googleId = oauth2User.getAttribute("sub");

            if (googleId != null) {
                user = userRepository.findByGoogleId(googleId)
                        .orElse(null);
            }
        }

        String email = principal instanceof OAuth2User oauth2User
                ? oauth2User.getAttribute("email")
                : principal instanceof String principalEmail
                        ? principalEmail
                        : authentication.getName();

        if (user == null && email != null && !email.isBlank()) {
            user = userRepository.findByEmailIgnoreCase(email.trim()).orElse(null);
        }

        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "User not found"));
        }

        user = authService.applyConfiguredAdminRole(user);
        refreshSessionRole(authentication, user, httpRequest, httpResponse);
        return ResponseEntity.ok(createUserResponse(user));
    }

    @PostMapping("/verify-email")
    public ResponseEntity<?> verifyEmail(
            @RequestBody VerifyEmailRequest request) {

        try {
            if (request.getEmail() == null || request.getEmail().isBlank()) {
                return ResponseEntity.badRequest()
                        .body(Map.of("message", "Email is required"));
            }

            if (request.getOtp() == null || request.getOtp().isBlank()) {
                return ResponseEntity.badRequest()
                        .body(Map.of("message", "OTP is required"));
            }

            otpService.verifyEmail(request.getEmail(), request.getOtp());

            return ResponseEntity.ok(
                    Map.of("message", "Email verified successfully")
            );

        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", errorMessage(e, "Email verification failed")));
        }
    }

    @PostMapping("/resend-verification")
    public ResponseEntity<?> resendVerification(
            @RequestBody Map<String, String> request) {

        try {
            String email = request.get("email");

            if (email == null || email.isBlank()) {
                return ResponseEntity.badRequest()
                        .body(Map.of("message", "Email is required"));
            }

            otpService.sendVerificationOtp(email);

            return ResponseEntity.ok(
                    Map.of("message", "Verification OTP sent successfully")
            );

        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", errorMessage(e, "Unable to send verification OTP")));
        }
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<?> forgotPassword(
            @RequestBody Map<String, String> request) {

        String email = request.get("email");

        try {
            otpService.sendPasswordResetOtp(email);
        } catch (RuntimeException e) {
            // Keep the response independent of account existence.
        }

        return ResponseEntity.ok(
                Map.of(
                        "message",
                        "If an eligible account exists, a reset code has been sent."
                )
        );
    }

    @PostMapping("/reset-password")
    public ResponseEntity<?> resetPassword(
            @RequestBody ResetPasswordRequest request) {

        try {
            otpService.resetPassword(
                    request.getEmail(),
                    request.getOtp(),
                    request.getPassword(),
                    request.getConfirmPassword(),
                    passwordEncoder
            );

            return ResponseEntity.ok(
                    Map.of("message", "Password reset successfully.")
            );

        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", errorMessage(e, "Unable to reset password")));
        }
    }

    @PostMapping("/logout")
    public ResponseEntity<?> logout(HttpSession session) {

        SecurityContextHolder.clearContext();
        session.invalidate();

        return ResponseEntity.ok(
                Map.of("message", "Logout successful")
        );
    }

    private Map<String, Object> createUserResponse(UserEntity user) {

        Map<String, Object> response = new HashMap<>();

        response.put("id", user.getId());
        response.put("googleId", user.getGoogleId());
        response.put("name", user.getName());
        response.put("email", user.getEmail());
        response.put(
                "profilePicture",
                user.getProfilePicture() != null
                        ? user.getProfilePicture() : "/default-avatar.png"
        );
        response.put("role", SecurityRoles.normalize(user.getRole()));
        response.put("authProvider", user.getAuthProvider());
        response.put("hasPassword", user.getPassword() != null);
        response.put("emailVerified", user.isEmailVerified());
        response.put("phoneNumber", user.getPhoneNumber());
        response.put("phoneVerified", user.isPhoneVerified());
        response.put("smsOtpEnabled", smsService.isEnabled());
        response.put("createdAt", user.getCreatedAt());
        response.put("updatedAt", user.getUpdatedAt());

        return response;
    }

    private String errorMessage(RuntimeException exception, String fallback) {
        return exception.getMessage() != null
                ? exception.getMessage()
                : fallback;
    }

    private UserEntity authenticatedUser(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new org.springframework.web.server.ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in first");
        }
        String email = authentication.getName();
        if (authentication.getPrincipal() instanceof OAuth2User oauth2User) {
            String oauthEmail = oauth2User.getAttribute("email");
            if (oauthEmail != null) email = oauthEmail;
        }
        return userRepository.findByEmailIgnoreCase(email.trim())
                .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(HttpStatus.UNAUTHORIZED, "Account not found"));
    }

    /** Keep stored session permissions aligned with the account's current role. */
    private void refreshSessionRole(
            Authentication authentication,
            UserEntity user,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse) {
        String expectedAuthority = SecurityRoles.authority(user.getRole());
        List<String> currentRoleAuthorities = authentication.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .filter(authority -> authority.startsWith("ROLE_"))
                .toList();

        if (currentRoleAuthorities.size() == 1
                && expectedAuthority.equals(currentRoleAuthorities.get(0))) {
            return;
        }

        List<GrantedAuthority> refreshedAuthorities = authentication.getAuthorities().stream()
                .filter(authority -> !authority.getAuthority().startsWith("ROLE_"))
                .collect(java.util.stream.Collectors.toCollection(java.util.ArrayList::new));
        refreshedAuthorities.add(new SimpleGrantedAuthority(expectedAuthority));

        UsernamePasswordAuthenticationToken refreshedAuthentication =
                new UsernamePasswordAuthenticationToken(
                        authentication.getPrincipal(),
                        null,
                        refreshedAuthorities);
        refreshedAuthentication.setDetails(authentication.getDetails());

        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(refreshedAuthentication);
        SecurityContextHolder.setContext(context);
        securityContextRepository.saveContext(context, httpRequest, httpResponse);
    }
}
