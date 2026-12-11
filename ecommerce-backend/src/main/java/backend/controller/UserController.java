package ecommerce_backend.controller;

import ecommerce_backend.model.User;
import ecommerce_backend.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins ={ "http://localhost:5173",
        "https://ecommerce-frontend-mmki.onrender.com" })
public class UserController {

    @Autowired
    private UserService userService;

    @PostMapping("/register")
    public User registerUser(@RequestBody User user) {

        return userService.registerUser(user);
    }

    @PostMapping("/login")
    public ResponseEntity<?> loginUser(@RequestBody User user) {



        User loggedUser = userService.loginUser(user.getEmail(), user.getPassword());

        System.out.println("Logged User = " + loggedUser);

        if (loggedUser == null) {
            return ResponseEntity
                    .status(HttpStatus.UNAUTHORIZED)
                    .body("Invalid Email or Password");
        }

        return ResponseEntity.ok(loggedUser);
    }
}