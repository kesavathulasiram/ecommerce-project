package ecommerce_backend.repository;

import ecommerce_backend.model.AuthToken;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.time.Instant;

public interface AuthTokenRepository extends MongoRepository<AuthToken, String> {

    boolean existsByTokenHashAndType(String tokenHash, String type);

    void deleteByUserIdAndType(String userId, String type);

    void deleteByExpiresAtBefore(Instant instant);
}
