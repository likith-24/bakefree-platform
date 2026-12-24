package AI_pro.BakerySystem.ENTITY;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
@Document(collection = "bakery")
public class BakeryEntity {
    @Id
    private String id;
    private String name;
    private String description;
    private double price;
    private String category;
    private int stock;
    private String imageUrl;
}
