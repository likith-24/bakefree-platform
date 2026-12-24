package AI_pro.BakerySystem.CONTROLLER;

import AI_pro.BakerySystem.SERVICES.DeliveryAreaService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class DeliveryAreaController {

    private final DeliveryAreaService deliveryAreaService;

    @GetMapping("/delivery-areas")
    public DeliveryAreasResponse publicDeliveryAreas() {
        return new DeliveryAreasResponse(deliveryAreaService.getCities());
    }

    @GetMapping("/admin/delivery-areas")
    public DeliveryAreasResponse adminDeliveryAreas() {
        return new DeliveryAreasResponse(deliveryAreaService.getCities());
    }

    @PutMapping("/admin/delivery-areas")
    public DeliveryAreasResponse updateDeliveryAreas(@RequestBody UpdateDeliveryAreasRequest request) {
        List<String> cities = request == null ? null : request.cities();
        return new DeliveryAreasResponse(deliveryAreaService.saveCities(cities));
    }

    public record UpdateDeliveryAreasRequest(List<String> cities) { }
    public record DeliveryAreasResponse(List<String> cities) { }
}
