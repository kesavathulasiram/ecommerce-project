package ecommerce_backend.repository;

import ecommerce_backend.model.InventoryLog;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface InventoryLogRepository extends MongoRepository<InventoryLog, String> {
    List<InventoryLog> findTop100ByOrderByCreatedAtDesc();
}
