package ecommerce_backend.repository;

import ecommerce_backend.model.WebhookEvent;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface WebhookEventRepository extends MongoRepository<WebhookEvent, String> {

}
