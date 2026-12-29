package ecommerce_backend.controller;

import ecommerce_backend.dto.AddressRequest;
import ecommerce_backend.model.Address;
import ecommerce_backend.security.SecurityUtils;
import ecommerce_backend.service.AddressService;
import ecommerce_backend.service.GeocodeService;
import ecommerce_backend.service.RateLimiter;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class AddressController {

    private final AddressService addressService;
    private final GeocodeService geocodeService;
    private final RateLimiter rateLimiter;

    public AddressController(AddressService addressService, GeocodeService geocodeService, RateLimiter rateLimiter) {
        this.addressService = addressService;
        this.geocodeService = geocodeService;
        this.rateLimiter = rateLimiter;
    }

    @GetMapping("/addresses")
    public List<Address> list() {
        return addressService.list(SecurityUtils.currentUserId());
    }

    @PostMapping("/addresses")
    @ResponseStatus(HttpStatus.CREATED)
    public Address create(@Valid @RequestBody AddressRequest request) {
        return addressService.create(SecurityUtils.currentUserId(), request);
    }

    @PutMapping("/addresses/{id}")
    public Address update(@PathVariable String id, @Valid @RequestBody AddressRequest request) {
        return addressService.update(SecurityUtils.currentUserId(), id, request);
    }

    @DeleteMapping("/addresses/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable String id) {
        addressService.delete(SecurityUtils.currentUserId(), id);
    }

    /** Validates an address without saving it (for the checkout form). */
    @PostMapping("/addresses/validate")
    public Map<String, Boolean> validate(@Valid @RequestBody AddressRequest request) {
        AddressService.validate(request);
        return Map.of("valid", true);
    }

    /** Called only after the customer pressed "Use my current location" and allowed the browser permission. */
    @GetMapping("/geocode/reverse")
    public Map<String, String> reverse(@RequestParam double lat, @RequestParam double lon) {
        rateLimiter.check("geocode:" + SecurityUtils.currentUserId(), 20, Duration.ofMinutes(10));
        return geocodeService.reverse(lat, lon);
    }
}
