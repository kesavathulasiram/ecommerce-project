package ecommerce_backend.repository;

import ecommerce_backend.model.User;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserRepository extends JpaRepository<User, Integer> {
 User findByEmailAndPassword(String email,String password);
}