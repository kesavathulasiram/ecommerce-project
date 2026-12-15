package ecommerce_backend.security;

import ecommerce_backend.model.User;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;

@Service
public class JwtService {

    private static final String ISSUER = "ecommerce-backend";

    private final JwtEncoder jwtEncoder;
    private final long accessMinutes;

    public JwtService(JwtEncoder jwtEncoder, @Value("${app.jwt.access-minutes}") long accessMinutes) {
        this.jwtEncoder = jwtEncoder;
        this.accessMinutes = accessMinutes;
    }

    public String createAccessToken(User user) {
        Instant now = Instant.now();

        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(ISSUER)
                .subject(user.getId())
                .issuedAt(now)
                .expiresAt(now.plus(Duration.ofMinutes(accessMinutes)))
                .claim("role", user.getRole() == null ? "USER" : user.getRole())
                .build();

        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();

        return jwtEncoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
    }

    public long getAccessSeconds() {
        return accessMinutes * 60;
    }
}
