package AI_pro.BakerySystem.CONTROLLER;

import AI_pro.BakerySystem.IO.BakeryRequest;
import AI_pro.BakerySystem.IO.BakeryResponse;
import AI_pro.BakerySystem.SERVICES.BakeryService;
import tools.jackson.databind.ObjectMapper;
import lombok.AllArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/BakeryManagement")
@AllArgsConstructor
public class BakeryController {

    private final BakeryService bakeryService;
    private final ObjectMapper objectMapper;

    @PostMapping(consumes = "multipart/form-data")
    public BakeryResponse addFood(
            @RequestPart("Bakery") String bakeryString,
            @RequestPart("file") MultipartFile file) throws Exception {

        BakeryRequest request = objectMapper.readValue(bakeryString, BakeryRequest.class);
        return bakeryService.addFood(request, file);
    }

    @GetMapping
    public List<BakeryResponse> readBakery() {
        return bakeryService.readBakery();
    }

    @GetMapping("/{id}")
    public BakeryResponse readBakery(@PathVariable String id) {
        return bakeryService.readBakery(id);
    }

    @PutMapping(value = "/{id}", consumes = "multipart/form-data")
    public BakeryResponse updateFood(
            @PathVariable String id,
            @RequestPart("Bakery") String bakeryString,
            @RequestPart(value = "file", required = false) MultipartFile file) throws Exception {

        BakeryRequest request = objectMapper.readValue(bakeryString, BakeryRequest.class);
        return bakeryService.updateFood(id, request, file);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteBakery(@PathVariable String id) {
        bakeryService.deleteBakery(id);
    }
}
