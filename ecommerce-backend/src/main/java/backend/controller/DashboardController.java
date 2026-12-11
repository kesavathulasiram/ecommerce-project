package ecommerce_backend.controller;

import ecommerce_backend.service.DashboardService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/dashboard")
@CrossOrigin(origins ={ "http://localhost:5173",
        "https://ecommerce-frontend-mmki.onrender.com" })
public class DashboardController {

    @Autowired
    private DashboardService dashboardService;

    @GetMapping
    public Map<String, Object> getDashboard() {
        return dashboardService.getDashboard();
    }
}