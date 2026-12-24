package AI_pro.BakerySystem.REPOSITORY;

import AI_pro.BakerySystem.ENTITY.OtpChallengeEntity;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.Optional;

public interface OtpChallengeRepository extends MongoRepository<OtpChallengeEntity, String> {
    Optional<OtpChallengeEntity> findFirstByPurposeAndSubjectKeyOrderByCreatedAtDesc(
            String purpose, String subjectKey);
}