package AI_pro.BakerySystem.REPOSITORY;

import AI_pro.BakerySystem.ENTITY.UserEntity;
import AI_pro.BakerySystem.CONFIG.SecurityRoles;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.Comparator;
import java.util.List;
import java.util.Optional;

public interface UserRepository extends MongoRepository<UserEntity, String> {

    List<UserEntity> findAllByGoogleId(String googleId);

    default Optional<UserEntity> findByGoogleId(String googleId) {
        return findAllByGoogleId(googleId).stream()
                .sorted(preferredAccountOrderForDisplay())
                .findFirst();
    }

    List<UserEntity> findAllByEmailIgnoreCase(String email);

    default Optional<UserEntity> findByEmailIgnoreCase(String email) {
        return findAllByEmailIgnoreCase(email).stream()
                .sorted(preferredAccountOrderForDisplay())
                .findFirst();
    }

    static Comparator<UserEntity> preferredAccountOrderForDisplay() {
        return Comparator
                .comparing((UserEntity user) -> !"ADMIN".equals(SecurityRoles.normalize(user.getRole())))
                .thenComparing(user -> !user.isEmailVerified())
                .thenComparing(user -> user.getPassword() == null)
                .thenComparing(UserEntity::getCreatedAt, Comparator.nullsLast(Comparator.naturalOrder()))
                .thenComparing(UserEntity::getId, Comparator.nullsLast(Comparator.naturalOrder()));
    }

    Optional<UserEntity> findByPhoneNumber(String phoneNumber);

    boolean existsByPhoneNumber(String phoneNumber);
}
