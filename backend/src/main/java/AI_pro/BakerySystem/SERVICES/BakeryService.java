package AI_pro.BakerySystem.SERVICES;

import AI_pro.BakerySystem.IO.BakeryRequest;
import AI_pro.BakerySystem.IO.BakeryResponse;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

public interface BakeryService {
    String uploadFile(MultipartFile file);
    BakeryResponse addFood(BakeryRequest request, MultipartFile file);
    List<BakeryResponse> readBakery();
    BakeryResponse readBakery(String id);
    BakeryResponse updateFood(String id, BakeryRequest request, MultipartFile file);
    boolean deleteFile(String filename);
    void deleteBakery(String id);
}
