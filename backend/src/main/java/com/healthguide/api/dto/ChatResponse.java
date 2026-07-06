package com.healthguide.api.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;

public record ChatResponse(
        @JsonProperty("session_id") String sessionId,
        String reply,
        List<Source> sources,
        @JsonProperty("safety_notice") String safetyNotice,
        @JsonProperty("is_emergency") boolean emergency
) {
}
