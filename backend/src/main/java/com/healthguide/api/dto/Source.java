package com.healthguide.api.dto;

public record Source(String title, String url) {
    public Source(String title) {
        this(title, null);
    }
}
