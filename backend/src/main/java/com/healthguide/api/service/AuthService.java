package com.healthguide.api.service;

import com.healthguide.api.dto.AuthRequest;
import com.healthguide.api.dto.AuthResponse;
import com.healthguide.api.dto.UserRead;
import com.healthguide.api.entity.User;
import com.healthguide.api.exception.ApiException;
import com.healthguide.api.repository.UserRepository;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.HexFormat;
import java.util.Locale;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {
    private static final int PBKDF2_ITERATIONS = 120_000;
    private static final int PBKDF2_KEY_LENGTH = 256;
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final AuthTokenService tokenService;

    public AuthService(UserRepository userRepository, AuthTokenService tokenService) {
        this.userRepository = userRepository;
        this.tokenService = tokenService;
    }

    @Transactional
    public AuthResponse register(AuthRequest request) {
        String email = normalizeEmail(request.email());
        if (userRepository.existsByEmail(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "Email is already registered");
        }

        User user = new User();
        user.setEmail(email);
        user.setPasswordHash(hashPassword(request.password()));
        userRepository.save(user);

        return authResponse(user);
    }

    @Transactional(readOnly = true)
    public AuthResponse login(AuthRequest request) {
        String email = normalizeEmail(request.email());
        User user = userRepository.findByEmail(email)
                .filter(found -> verifyPassword(request.password(), found.getPasswordHash()))
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email or password"));

        return authResponse(user);
    }

    @Transactional(readOnly = true)
    public User requireUser(String authorizationHeader) {
        String userId = tokenService.requireUserId(authorizationHeader);
        return userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Invalid authentication token"));
    }

    public UserRead toUserRead(User user) {
        return new UserRead(user.getId(), user.getEmail(), user.getCreatedAt());
    }

    private AuthResponse authResponse(User user) {
        return new AuthResponse(tokenService.createToken(user.getId(), user.getEmail(), "user"), "bearer", user.getEmail(), "user");
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private String hashPassword(String password) {
        byte[] saltBytes = new byte[16];
        SECURE_RANDOM.nextBytes(saltBytes);
        String salt = HexFormat.of().formatHex(saltBytes);
        String digest = pbkdf2Hex(password, salt);
        return "pbkdf2_sha256$" + salt + "$" + digest;
    }

    private boolean verifyPassword(String password, String passwordHash) {
        String[] parts = passwordHash.split("\\$", 3);
        if (parts.length != 3 || !"pbkdf2_sha256".equals(parts[0])) {
            return false;
        }

        String digest = pbkdf2Hex(password, parts[1]);
        return MessageDigest.isEqual(digest.getBytes(StandardCharsets.UTF_8), parts[2].getBytes(StandardCharsets.UTF_8));
    }

    private String pbkdf2Hex(String password, String salt) {
        try {
            PBEKeySpec spec = new PBEKeySpec(password.toCharArray(), salt.getBytes(StandardCharsets.UTF_8), PBKDF2_ITERATIONS, PBKDF2_KEY_LENGTH);
            byte[] encoded = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded();
            return HexFormat.of().formatHex(encoded);
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to hash password", ex);
        }
    }
}
