package ecommerce_backend.service;

import ecommerce_backend.dto.DashboardDTO;
import ecommerce_backend.repository.OrderRepository;
import ecommerce_backend.repository.ProductRepository;
import ecommerce_backend.repository.UserRepository;
import ecommerce_backend.model.Order;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class DashboardService {

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private OrderRepository orderRepository;

    public Map<String, Object> getDashboard() {

        Map<String, Object> data = new HashMap<>();

        data.put("totalProducts", productRepository.count());

        data.put("totalUsers", userRepository.count());

        data.put("totalOrders", orderRepository.count());

        List<Order> orders = orderRepository.findAll();


        double revenue = 0;

        for (Order order : orders) {

            if ("PLACED".equals(order.getStatus())) {
                revenue += order.getTotalAmount();
            }

        }

        data.put("totalRevenue", revenue);
        long lowStock = productRepository.findAll()
                .stream()
                .filter(p -> p.getStock() != null && p.getStock() <= 5)
                .count();

        data.put("lowStockProducts", lowStock);

        return data;
    }

}