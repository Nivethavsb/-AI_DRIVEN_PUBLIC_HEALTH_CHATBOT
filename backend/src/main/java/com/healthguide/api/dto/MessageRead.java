package com.healthguide.api.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.time.Instant;

public record MessageRead(
        Long id,
        String role,
        String content,
        @JsonProperty("created_at") Instant createdAt
) {
}
