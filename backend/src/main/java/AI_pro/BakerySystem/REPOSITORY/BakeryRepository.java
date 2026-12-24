package AI_pro.BakerySystem.REPOSITORY;

import AI_pro.BakerySystem.ENTITY.BakeryEntity;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface BakeryRepository extends MongoRepository<BakeryEntity,String> {
}
