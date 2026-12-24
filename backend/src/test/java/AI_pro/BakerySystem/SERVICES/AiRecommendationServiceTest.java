package AI_pro.BakerySystem.SERVICES;

import AI_pro.BakerySystem.ENTITY.BakeryEntity;
import AI_pro.BakerySystem.IO.AiRecommendationRequest;
import AI_pro.BakerySystem.IO.AiRecommendationResponse.RecommendedItem;
import AI_pro.BakerySystem.REPOSITORY.BakeryRepository;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class AiRecommendationServiceTest {
    private final BakeryRepository repository = mock(BakeryRepository.class);
    private final AiRecommendationService service = new AiRecommendationService(repository);
    private final JsonMapper mapper = JsonMapper.builder().build();
    private final AtomicReference<String> requestBody = new AtomicReference<>();
    private final AtomicInteger calls = new AtomicInteger();
    private HttpServer server;
    private volatile String aiContent;
    private volatile int statusCode = 200;

    @BeforeEach
    void startMockProvider() throws IOException {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/chat/completions", exchange -> {
            try (exchange) {
                calls.incrementAndGet();
                requestBody.set(new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
                byte[] data = mapper.writeValueAsBytes(Map.of("choices", List.of(
                        Map.of("message", Map.of("content", aiContent), "finish_reason", "stop")
                )));
                exchange.getResponseHeaders().set("Content-Type", "application/json");
                exchange.sendResponseHeaders(statusCode, data.length);
                exchange.getResponseBody().write(data);
            }
        });
        server.start();
        ReflectionTestUtils.setField(service, "apiKey", "fake-key");
        ReflectionTestUtils.setField(service, "apiUrl", "http://127.0.0.1:" + server.getAddress().getPort());
        ReflectionTestUtils.setField(service, "model", "test-model");
    }

    @AfterEach
    void stopMockProvider() {
        server.stop(0);
    }

    @Test
    void ranksTheWholeCatalogBeforeApplyingTheLimitAndUsesExactPrices() {
        List<BakeryEntity> catalog = new ArrayList<>();
        for (int i = 0; i < 20; i++) {
            catalog.add(item("roll-" + i, "Bread Roll " + i, "Bread", "", 50, 2));
        }
        catalog.add(item("sold-out", "Chocolate Cake", "Cakes", "", 500, 0));
        catalog.add(item("over", "Chocolate Cake", "Cakes", "", 650, 2));
        catalog.add(item("boundary", "Chocolate Layer Cake", "Cakes", "", 600, 2));
        catalog.add(item("match", "Chocolate Layer Cake", "Cakes", "", 599.5, 2));
        when(repository.findAll()).thenReturn(catalog);
        aiContent = """
                {"answer":"Try our Chocolate Layer Cake for ₹100.", "recommended_items":[1]}
                """;

        var result = service.recommend(new AiRecommendationRequest("Best chocolate cake under ₹600?", "", "", 800.0));

        assertFalse(result.fallback());
        assertEquals("test-model", result.modelUsed());
        assertEquals(List.of("match"), result.recommendations().stream().map(RecommendedItem::id).toList());
        assertEquals(599.5, result.recommendations().getFirst().price());
        assertFalse(result.answer().contains("₹100"));
        String modelPrompt = mapper.readTree(requestBody.get()).path("messages").path(0).path("content").asText();
        assertTrue(modelPrompt.contains("599.5"));
        assertFalse(modelPrompt.contains("650"));
    }

    @Test
    void keepsAnIntentionalEmptyListForAnInformationalAnswer() {
        when(repository.findAll()).thenReturn(List.of(item("roll", "Bread Roll", "Bread", "", 50, 2)));
        aiContent = """
                {"answer":"Croissants get their layers from folded dough.", "recommended_items":[]}
                """;

        var result = service.recommend(new AiRecommendationRequest("Why are croissants flaky?", "", "", null));

        assertFalse(result.fallback());
        assertEquals("Croissants get their layers from folded dough.", result.answer());
        assertTrue(result.recommendations().isEmpty());
    }

    @Test
    void invalidNumbersAndProviderErrorsUseTheSameRankedAndFilteredFallback() {
        List<BakeryEntity> catalog = new ArrayList<>(List.of(
                item("unknown", "Chocolate Cake", "Cakes", "", 450, 2),
                item("match", "Chocolate Cake", "Cakes", "Eggless", 450, 2),
                item("sold-out", "Chocolate Cake", "Cakes", "Eggless", 450, 0),
                item("expensive", "Chocolate Cake", "Cakes", "Eggless", 650, 2),
                item("with-egg", "Chocolate Cake (not eggless)", "Cakes", "", 450, 2),
                item("other", "Vanilla Cake", "Cakes", "Eggless", 450, 2)
        ));
        when(repository.findAll()).thenReturn(catalog);
        aiContent = """
                {"answer":"Try this arbitrary product.", "recommended_items":[2,99]}
                """;
        var request = new AiRecommendationRequest("Chocolate cake", "", "Eggless", 600.0);

        var invalidResponse = service.recommend(request);
        statusCode = 503;
        Collections.reverse(catalog);
        var networkError = service.recommend(request);

        assertTrue(invalidResponse.fallback());
        assertEquals(List.of("match"), invalidResponse.recommendations().stream().map(RecommendedItem::id).toList());
        assertEquals(invalidResponse, networkError);
    }

    @Test
    void returnsNoCardsWhenNothingFitsOrAllergyInformationIsUnavailable() {
        when(repository.findAll()).thenReturn(List.of(item("cake", "Chocolate Cake", "Cakes", "", 650, 2)));
        var overBudget = service.recommend(new AiRecommendationRequest("Cake", "", "", 400.0));
        var allergy = service.recommend(new AiRecommendationRequest("Which cakes are safe for an egg allergy?", "", "", null));

        assertTrue(overBudget.recommendations().isEmpty());
        assertTrue(allergy.recommendations().isEmpty());
        assertTrue(allergy.answer().contains("BakeFree staff"));
        assertEquals(0, calls.get());
    }

    @Test
    void fallbackDoesNotSubstituteVanillaForChocolateWhenOnlyVanillaFitsTheBudget() {
        when(repository.findAll()).thenReturn(List.of(
                item("chocolate", "Chocolate Cake", "Cakes", "", 850, 2),
                item("vanilla", "Vanilla Cake", "Cakes", "", 190, 2)
        ));
        statusCode = 503;
        aiContent = "{}";

        var result = service.recommend(new AiRecommendationRequest("Chocolate cake under INR 600", "", "", null));

        assertTrue(result.fallback());
        assertTrue(result.recommendations().isEmpty());
    }

    @Test
    void migratesTheRetiredGroqModelAndHonorsOtherProviderOverrides() {
        ReflectionTestUtils.setField(service, "model", "llama-3.1-8b-instant");
        assertEquals("openai/gpt-oss-20b", ReflectionTestUtils.invokeMethod(service, "resolveModel", true));
        assertEquals("llama-3.1-8b-instant", ReflectionTestUtils.invokeMethod(service, "resolveModel", false));
        ReflectionTestUtils.setField(service, "model", "custom-model");
        assertEquals("custom-model", ReflectionTestUtils.invokeMethod(service, "resolveModel", true));
    }

    private BakeryEntity item(String id, String name, String category, String description, double price, int stock) {
        return BakeryEntity.builder().id(id).name(name).category(category).description(description).price(price).stock(stock).build();
    }
}
