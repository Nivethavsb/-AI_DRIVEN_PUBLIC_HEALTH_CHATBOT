package com.healthguide.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SessionUpdate(@NotBlank @Size(max = 160) String title) {
}
