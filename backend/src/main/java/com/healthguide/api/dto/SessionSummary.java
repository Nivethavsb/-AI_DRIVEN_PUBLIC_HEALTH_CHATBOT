package com.healthguide.api.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.time.Instant;

public record SessionSummary(
        String id,
        String title,
        @JsonProperty("created_at") Instant createdAt,
        @JsonProperty("updated_at") Instant updatedAt
) {
}
