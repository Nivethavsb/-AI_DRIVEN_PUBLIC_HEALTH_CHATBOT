package com.healthguide.api.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.healthguide.api.exception.ApiException;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

@Service
public class AuthTokenService {
    private final String secret;
    private final ObjectMapper objectMapper;

    public AuthTokenService(@Value("${healthguide.auth-secret}") String secret, ObjectMapper objectMapper) {
        this.secret = secret;
        this.objectMapper = objectMapper;
    }

    public String createToken(String userId, String email, String role) {
        try {
            String payload = objectMapper.writeValueAsString(Map.of(
                    "sub", userId,
                    "email", email,
                    "role", role,
                    "exp", Instant.now().getEpochSecond() + 86_400
            ));
            String payloadPart = encode(payload.getBytes(StandardCharsets.UTF_8));
            return payloadPart + "." + sign(payloadPart);
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to create authentication token", ex);
        }
    }

    public String requireUserId(String authorizationHeader) {
        if (authorizationHeader == null || !authorizationHeader.startsWith("Bearer ")) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Authentication is required");
        }

        String token = authorizationHeader.substring("Bearer ".length()).trim();
        String[] parts = token.split("\\.", 2);
        if (parts.length != 2) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid authentication token");
        }

        String payloadJson;
        try {
            payloadJson = new String(Base64.getUrlDecoder().decode(parts[0]), StandardCharsets.UTF_8);
        } catch (IllegalArgumentException ex) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid authentication token");
        }

        if (!sign(parts[0]).equals(parts[1])) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid authentication token");
        }

        try {
            JsonNode payload = objectMapper.readTree(payloadJson);
            if (!"user".equals(payload.path("role").asText())) {
                throw new ApiException(HttpStatus.FORBIDDEN, "User access required");
            }
            if (payload.path("exp").asLong(0) < Instant.now().getEpochSecond()) {
                throw new ApiException(HttpStatus.UNAUTHORIZED, "Token expired");
            }
            String subject = payload.path("sub").asText();
            if (subject == null || subject.isBlank()) {
                throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid authentication token");
            }
            return subject;
        } catch (ApiException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid authentication token");
        }
    }

    private String sign(String payload) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return encode(mac.doFinal(payload.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to sign authentication token", ex);
        }
    }

    private String encode(byte[] bytes) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
