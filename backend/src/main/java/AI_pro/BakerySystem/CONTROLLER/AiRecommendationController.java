package AI_pro.BakerySystem.CONTROLLER;

import AI_pro.BakerySystem.IO.AiRecommendationRequest;
import AI_pro.BakerySystem.IO.AiRecommendationResponse;
import AI_pro.BakerySystem.SERVICES.AiRecommendationService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/public/ai")
@RequiredArgsConstructor
public class AiRecommendationController {

    private final AiRecommendationService aiRecommendationService;

    @PostMapping("/recommend")
    public AiRecommendationResponse recommend(@RequestBody(required = false) AiRecommendationRequest request) {
        return aiRecommendationService.recommend(
                request != null ? request : new AiRecommendationRequest("", "", "", null)
        );
    }
}
