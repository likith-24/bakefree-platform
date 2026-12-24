package AI_pro.BakerySystem.REPOSITORY;

import AI_pro.BakerySystem.ENTITY.EmailOutboxEntity;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.Optional;

public interface EmailOutboxRepository extends MongoRepository<EmailOutboxEntity, String> {
    Optional<EmailOutboxEntity> findByDedupeKey(String dedupeKey);
}
