package ecommerce_backend.service;

import ecommerce_backend.model.User;
import ecommerce_backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

@Service
public class UserService {

    @Autowired
    private UserRepository userRepository;

    public User registerUser(User user) {

        user.setRole("USER");

        return userRepository.save(user);

    }
  public User loginUser(String email,String password){
        return userRepository.findByEmailAndPassword(email, password);
  }
}