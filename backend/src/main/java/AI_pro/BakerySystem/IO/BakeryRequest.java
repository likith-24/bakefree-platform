package AI_pro.BakerySystem.IO;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class BakeryRequest {
    private String name;
    private String description;
    private double price;
    private String category;
    private int stock;
}
