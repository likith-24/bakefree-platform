package AI_pro.BakerySystem.CONFIG;

import AI_pro.BakerySystem.SERVICES.CustomOAuth2UserService;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
public class SecurityConfig {

    private final CustomOAuth2UserService customOAuth2UserService;
    private final String customerFrontendUrl;
    private final String adminFrontendUrl;

    public SecurityConfig(
            CustomOAuth2UserService customOAuth2UserService,
            @Value("${app.frontend-url:http://localhost:5173}") String customerFrontendUrl,
            @Value("${app.admin-frontend-url:http://localhost:5175}") String adminFrontendUrl
    ) {
        this.customOAuth2UserService = customOAuth2UserService;
        this.customerFrontendUrl = customerFrontendUrl.replaceAll("/+$", "");
        this.adminFrontendUrl = adminFrontendUrl.replaceAll("/+$", "");
    }

    private List<String> parseOrigins(String raw) {
        if (raw == null || raw.isBlank()) return List.of();
        return Arrays.stream(raw.split(","))
                .map(String::trim)
                .map(s -> s.replaceAll("/+$", ""))
                .filter(s -> !s.isBlank())
                .toList();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public SecurityContextRepository securityContextRepository() {
        return new HttpSessionSecurityContextRepository();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();

        List<String> originPatterns = new ArrayList<>(List.of(
                "http://localhost:5173",
                "http://127.0.0.1:5173",
                "http://localhost:5174",
                "http://127.0.0.1:5174",
                "http://localhost:5175",
                "http://127.0.0.1:5175",
                "http://localhost:3000",
                "http://127.0.0.1:3000",
                "http://localhost:*",
                "http://127.0.0.1:*"
        ));

        originPatterns.addAll(parseOrigins(customerFrontendUrl));
        originPatterns.addAll(parseOrigins(adminFrontendUrl));

        configuration.setAllowedOriginPatterns(originPatterns);

        configuration.setAllowedMethods(List.of(
                "GET",
                "POST",
                "PUT",
                "PATCH",
                "DELETE",
                "OPTIONS"
        ));

        configuration.setAllowedHeaders(List.of("*"));
        configuration.setExposedHeaders(List.of("X-XSRF-TOKEN"));
        configuration.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source =
                new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration("/**", configuration);

        return source;
    }

    @Bean
    public AuthenticationSuccessHandler googleLoginSuccessHandler(
            SecurityContextRepository securityContextRepository
    ) {
        return (request, response, authentication) -> {
            SecurityContext context = SecurityContextHolder.createEmptyContext();
            context.setAuthentication(authentication);
            SecurityContextHolder.setContext(context);
            securityContextRepository.saveContext(context, request, response);

            boolean isAdmin = authentication.getAuthorities()
                    .stream()
                    .anyMatch(authority ->
                            "ROLE_ADMIN".equals(
                                    authority.getAuthority()
                            )
                    );

            if (isAdmin) {
                response.sendRedirect(adminFrontendUrl + "/");
            } else {
                response.sendRedirect(customerFrontendUrl + "/");
            }
        };
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            SecurityContextRepository securityContextRepository,
            AuthenticationSuccessHandler googleLoginSuccessHandler
    ) throws Exception {

        http
                .cors(Customizer.withDefaults())

                .exceptionHandling(exceptions -> exceptions
                        .authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED))
                )

                .csrf(csrf -> {
                    CookieCsrfTokenRepository repo = CookieCsrfTokenRepository.withHttpOnlyFalse();
                    repo.setCookieCustomizer(cookie -> cookie
                            .sameSite("None")
                            .secure(true));
                    csrf.csrfTokenRepository(repo)
                            // Razorpay signs webhook payloads with a separate shared-secret HMAC.
                            .ignoringRequestMatchers("/api/orders/razorpay/webhook", "/api/public/ai/**");
                })

                .securityContext(securityContext ->
                        securityContext
                                .securityContextRepository(
                                        securityContextRepository
                                )
                                .requireExplicitSave(false)
                )

                .authorizeHttpRequests(auth -> auth

                        .requestMatchers(
                                "/error",
                                "/error/**",
                                "/oauth2/**",
                                "/login/**",
                                "/api/auth/**"
                        ).permitAll()

                        // Public AI recommendations and food Q&A
                        .requestMatchers("/api/public/ai/**").permitAll()

                        // Admin management endpoints contain customer/order data.
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")

                        // Razorpay validates webhook authenticity with its own HMAC signature.
                        .requestMatchers(HttpMethod.POST, "/api/orders/razorpay/webhook").permitAll()

                        // Customers can create and read only their own orders.
                        .requestMatchers("/api/orders/**").authenticated()

                        // Public read-only product catalogue
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/delivery-areas",
                                "/api/BakeryManagement",
                                "/api/BakeryManagement/"
                        ).permitAll()

                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/BakeryManagement/*"
                        ).permitAll()

                        // Product modifications require ADMIN
                        .requestMatchers(
                                "/api/BakeryManagement",
                                "/api/BakeryManagement/",
                                "/api/BakeryManagement/**"
                        ).hasRole("ADMIN")

                        .anyRequest().authenticated()
                )

                .oauth2Login(oauth -> oauth
                        .userInfoEndpoint(userInfo -> userInfo
                                .oidcUserService(
                                        customOAuth2UserService
                                )
                        )
                        .successHandler(
                                googleLoginSuccessHandler
                        )
                )

                .logout(logout -> logout
                        .logoutUrl("/logout")
                        .logoutSuccessUrl(
                                customerFrontendUrl + "/"
                        )
                        .invalidateHttpSession(true)
                        .clearAuthentication(true)
                );

        return http.build();
    }
}
