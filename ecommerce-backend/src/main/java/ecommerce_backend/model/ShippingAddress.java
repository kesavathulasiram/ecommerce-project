package ecommerce_backend.model;

/** Copy of the address at the time of ordering (later address edits never change old orders). */
public record ShippingAddress(String fullName, String phone, String house, String building, String street,
                              String area, String city, String district, String state, String pincode, String country) {

    public String oneLine() {
        StringBuilder sb = new StringBuilder();
        for (String part : new String[]{house, building, street, area, city, district, state}) {
            if (part != null && !part.isBlank()) {
                if (sb.length() > 0) {
                    sb.append(", ");
                }
                sb.append(part.trim());
            }
        }
        sb.append(" - ").append(pincode);
        if (country != null && !country.isBlank()) {
            sb.append(", ").append(country);
        }
        return sb.toString();
    }
}
