package ecommerce_backend.repository;

import ecommerce_backend.model.RefreshToken;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.time.Instant;

public interface RefreshTokenRepository extends MongoRepository<RefreshToken, String> {

    RefreshToken findByTokenHash(String tokenHash);

    void deleteByUserId(String userId);

    void deleteByExpiresAtBefore(Instant instant);

}
