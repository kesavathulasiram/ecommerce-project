package ecommerce_backend.config;

import ecommerce_backend.service.OrderService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;

/** Background housekeeping: cancels online orders that were never paid so their stock becomes available again. */
@Configuration
@EnableScheduling
public class Maintenance {

    private static final Logger log = LoggerFactory.getLogger(Maintenance.class);

    private final OrderService orderService;

    public Maintenance(OrderService orderService) {
        this.orderService = orderService;
    }

    @Scheduled(fixedDelay = 300000, initialDelay = 120000)
    public void expireUnpaidOrders() {
        try {
            int count = orderService.expireUnpaidOrders();
            if (count > 0) {
                log.info("Expired {} unpaid online order(s)", count);
            }
        } catch (RuntimeException e) {
            log.warn("Expiring unpaid orders failed: {}", e.getMessage());
        }
    }
}
