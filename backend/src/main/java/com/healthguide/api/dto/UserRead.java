package com.healthguide.api.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.time.Instant;

public record UserRead(
        String id,
        String email,
        @JsonProperty("created_at") Instant createdAt
) {
}
