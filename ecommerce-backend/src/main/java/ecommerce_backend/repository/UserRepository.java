package ecommerce_backend.repository;

import ecommerce_backend.model.User;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface UserRepository extends MongoRepository<User, String> {

    User findByEmail(String email);

    /** Case-insensitive and tolerant of legacy duplicate rows. */
    User findFirstByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByPhoneAndPhoneVerified(String phone, Boolean phoneVerified);
    User findFirstByPhoneAndPhoneVerified(String phone, Boolean phoneVerified);
    User findFirstByPhone(String phone);
    User findFirstByGoogleSub(String googleSub);

}
