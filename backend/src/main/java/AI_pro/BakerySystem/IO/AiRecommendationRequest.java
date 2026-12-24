package AI_pro.BakerySystem.IO;

public record AiRecommendationRequest(
        String prompt,
        String occasion,
        String preference,
        Double maxBudget
) {
}
