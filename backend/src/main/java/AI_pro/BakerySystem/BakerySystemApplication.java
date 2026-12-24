package AI_pro.BakerySystem;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class BakerySystemApplication {

	public static void main(String[] args) {
		SpringApplication.run(BakerySystemApplication.class, args);
	}

}
