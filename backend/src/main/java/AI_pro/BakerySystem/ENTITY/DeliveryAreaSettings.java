package AI_pro.BakerySystem.ENTITY;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.util.ArrayList;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "delivery_area_settings")
public class DeliveryAreaSettings {

    @Id
    private String id;
    private List<String> cities = new ArrayList<>();
}
