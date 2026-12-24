package AI_pro.BakerySystem.CONFIG;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class CorsConfig implements WebMvcConfigurer {

    private final String customerFrontendUrl;
    private final String adminFrontendUrl;

    public CorsConfig(
            @Value("${app.frontend-url:http://localhost:5173}") String customerFrontendUrl,
            @Value("${app.admin-frontend-url:http://localhost:5175}") String adminFrontendUrl
    ) {
        this.customerFrontendUrl = customerFrontendUrl;
        this.adminFrontendUrl = adminFrontendUrl;
    }

    private List<String> parseOrigins(String raw) {
        if (raw == null || raw.isBlank()) return List.of();
        return Arrays.stream(raw.split(","))
                .map(String::trim)
                .map(s -> s.replaceAll("/+$", ""))
                .filter(s -> !s.isBlank())
                .toList();
    }

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        List<String> originPatterns = new ArrayList<>(List.of(
                "http://localhost:5173",
                "http://localhost:5174",
                "http://localhost:5175",
                "http://localhost:3000",
                "http://127.0.0.1:5173",
                "http://127.0.0.1:5174",
                "http://127.0.0.1:5175",
                "http://127.0.0.1:3000",
                "http://localhost:*",
                "http://127.0.0.1:*"
        ));

        originPatterns.addAll(parseOrigins(customerFrontendUrl));
        originPatterns.addAll(parseOrigins(adminFrontendUrl));

        registry.addMapping("/api/**")
                .allowedOriginPatterns(originPatterns.toArray(new String[0]))
                .allowedMethods(
                        "GET",
                        "POST",
                        "PUT",
                        "PATCH",
                        "DELETE",
                        "OPTIONS"
                )
                .allowedHeaders("*")
                .exposedHeaders("X-XSRF-TOKEN")
                .allowCredentials(true);
    }
}
