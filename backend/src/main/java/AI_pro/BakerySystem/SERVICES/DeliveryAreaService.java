package AI_pro.BakerySystem.SERVICES;

import AI_pro.BakerySystem.ENTITY.DeliveryAreaSettings;
import lombok.RequiredArgsConstructor;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class DeliveryAreaService {

    private static final String SETTINGS_ID = "service-areas";
    private static final List<String> DEFAULT_CITIES = List.of("Vijayawada");

    private final MongoTemplate mongoTemplate;

    public List<String> getCities() {
        DeliveryAreaSettings settings = mongoTemplate.findById(SETTINGS_ID, DeliveryAreaSettings.class);
        if (settings == null || settings.getCities() == null) {
            return DEFAULT_CITIES;
        }
        return List.copyOf(settings.getCities());
    }

    public List<String> saveCities(List<String> requestedCities) {
        if (requestedCities == null || requestedCities.size() > 100) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Provide up to 100 delivery cities");
        }

        Map<String, String> uniqueCities = new LinkedHashMap<>();
        for (String requestedCity : requestedCities) {
            if (requestedCity == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Delivery city names cannot be blank");
            }
            String city = requestedCity.trim().replaceAll("\\s+", " ");
            if (city.isBlank() || city.length() > 80 || !city.matches("[\\p{L}][\\p{L} .'-]*")) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a valid city name (up to 80 characters)");
            }
            uniqueCities.putIfAbsent(city.toLowerCase(Locale.ROOT), city);
        }

        List<String> cities = new ArrayList<>(uniqueCities.values());
        mongoTemplate.save(new DeliveryAreaSettings(SETTINGS_ID, cities));
        return List.copyOf(cities);
    }

    public boolean isServiceable(String city) {
        if (city == null || city.isBlank()) return false;
        String requestedCity = normalize(city);
        return getCities().stream().anyMatch(available -> normalize(available).equals(requestedCity));
    }

    private String normalize(String city) {
        return city.trim().replaceAll("\\s+", " ").toLowerCase(Locale.ROOT);
    }
}
