package ecommerce_backend.service;

import ecommerce_backend.dto.AddressRequest;
import ecommerce_backend.exception.ApiException;
import ecommerce_backend.model.Address;
import ecommerce_backend.model.ShippingAddress;
import ecommerce_backend.repository.AddressRepository;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Service
public class AddressService {

    private static final int MAX_ADDRESSES = 10;

    /** Indian states and union territories (lower case, for comparison). */
    static final Set<String> STATES = Set.of(
            "andhra pradesh", "arunachal pradesh", "assam", "bihar", "chhattisgarh", "goa", "gujarat", "haryana",
            "himachal pradesh", "jharkhand", "karnataka", "kerala", "madhya pradesh", "maharashtra", "manipur",
            "meghalaya", "mizoram", "nagaland", "odisha", "punjab", "rajasthan", "sikkim", "tamil nadu", "telangana",
            "tripura", "uttar pradesh", "uttarakhand", "west bengal", "andaman and nicobar islands", "chandigarh",
            "dadra and nagar haveli and daman and diu", "delhi", "jammu and kashmir", "ladakh", "lakshadweep", "puducherry");

    private final AddressRepository repository;

    public AddressService(AddressRepository repository) {
        this.repository = repository;
    }

    /** Server-side check of an address (used for saved addresses and for addresses typed at checkout). */
    public static void validate(AddressRequest r) {
        if (!STATES.contains(normalizeState(r.state()))) {
            throw ApiException.badRequest("Select a valid Indian state or union territory");
        }

        String country = r.country();
        if (country != null && !country.isBlank() && !"india".equals(country.trim().toLowerCase(Locale.ROOT))) {
            throw ApiException.badRequest("We currently deliver only within India");
        }
    }

    static String normalizeState(String state) {
        return state == null ? "" : state.trim().toLowerCase(Locale.ROOT).replace("&", "and").replaceAll("\\s+", " ");
    }

    public static ShippingAddress toSnapshot(AddressRequest r) {
        return new ShippingAddress(r.fullName().trim(), r.phone(), r.house().trim(), blankToNull(r.building()), r.street().trim(),
                r.area().trim(), r.city().trim(), r.district().trim(), r.state().trim(), r.pincode(), "India");
    }

    public static ShippingAddress toSnapshot(Address a) {
        return new ShippingAddress(a.getFullName(), a.getPhone(), a.getHouse(), a.getBuilding(), a.getStreet(),
                a.getArea(), a.getCity(), a.getDistrict(), a.getState(), a.getPincode(), a.getCountry());
    }

    private static String blankToNull(String v) {
        return v == null || v.isBlank() ? null : v.trim();
    }

    public List<Address> list(String userId) {
        return repository.findByUserId(userId).stream()
                .sorted((a, b) -> Boolean.compare(b.isDefaultAddress(), a.isDefaultAddress()))
                .toList();
    }

    public Address get(String userId, String id) {
        Address address = repository.findById(id).orElseThrow(() -> ApiException.notFound("Address not found"));
        if (!userId.equals(address.getUserId())) {
            throw ApiException.notFound("Address not found"); // never reveal other people's ids
        }
        return address;
    }

    public Address create(String userId, AddressRequest request) {
        validate(request);

        List<Address> existing = repository.findByUserId(userId);
        if (existing.size() >= MAX_ADDRESSES) {
            throw ApiException.conflict("You can save up to " + MAX_ADDRESSES + " addresses");
        }

        Address address = new Address();
        address.setUserId(userId);
        address.setCreatedAt(Instant.now());
        apply(address, request);
        address.setDefaultAddress(existing.isEmpty() || Boolean.TRUE.equals(request.makeDefault()));

        if (address.isDefaultAddress()) {
            clearDefaults(existing);
        }

        return repository.save(address);
    }

    public Address update(String userId, String id, AddressRequest request) {
        validate(request);

        Address address = get(userId, id);
        apply(address, request);

        if (Boolean.TRUE.equals(request.makeDefault()) && !address.isDefaultAddress()) {
            clearDefaults(repository.findByUserId(userId));
            address.setDefaultAddress(true);
        }

        return repository.save(address);
    }

    public void delete(String userId, String id) {
        Address address = get(userId, id);
        repository.delete(address);

        if (address.isDefaultAddress()) {
            repository.findByUserId(userId).stream().findFirst().ifPresent(next -> {
                next.setDefaultAddress(true);
                repository.save(next);
            });
        }
    }

    private void clearDefaults(List<Address> addresses) {
        for (Address other : addresses) {
            if (other.isDefaultAddress()) {
                other.setDefaultAddress(false);
                repository.save(other);
            }
        }
    }

    private void apply(Address a, AddressRequest r) {
        a.setLabel(blankToNull(r.label()));
        a.setFullName(r.fullName().trim());
        a.setPhone(r.phone());
        a.setHouse(r.house().trim());
        a.setBuilding(blankToNull(r.building()));
        a.setStreet(r.street().trim());
        a.setArea(r.area().trim());
        a.setCity(r.city().trim());
        a.setDistrict(r.district().trim());
        a.setState(r.state().trim());
        a.setPincode(r.pincode());
        a.setCountry("India");
    }
}
