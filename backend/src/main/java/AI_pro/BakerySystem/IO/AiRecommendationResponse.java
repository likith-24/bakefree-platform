package AI_pro.BakerySystem.IO;

import java.util.List;

public record AiRecommendationResponse(
        String answer,
        List<RecommendedItem> recommendations,
        boolean fallback,
        String modelUsed
) {
    public record RecommendedItem(
            String id,
            String name,
            String category,
            double price,
            String imageUrl,
            String reason
    ) {
    }
}
