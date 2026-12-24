package AI_pro.BakerySystem.CONFIG;

import java.util.Locale;

public final class SecurityRoles {
    private SecurityRoles() { }

    public static String normalize(String value) {
        if (value == null || value.isBlank()) return "USER";
        String role = value.trim().toUpperCase(Locale.ROOT);
        if (role.startsWith("ROLE_")) role = role.substring("ROLE_".length());
        return "ADMIN".equals(role) ? "ADMIN" : "USER";
    }

    public static String authority(String value) {
        return "ROLE_" + normalize(value);
    }
}
