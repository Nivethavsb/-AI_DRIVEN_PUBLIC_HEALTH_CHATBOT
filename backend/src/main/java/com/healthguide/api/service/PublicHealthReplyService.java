package com.healthguide.api.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.healthguide.api.dto.Source;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

@Service
public class PublicHealthReplyService {
    public static final String SAFETY_NOTICE = "General public health information only. Not a diagnosis or medical advice.";

    private static final Set<String> EMERGENCY_TERMS = Set.of(
            "chest pain",
            "cannot breathe",
            "cant breathe",
            "can't breath",
            "can't breathe",
            "cannot breath",
            "cant breath",
            "cant brathe",
            "can't brathe",
            "difficulty breathing",
            "shortness of breath",
            "stroke",
            "severe bleeding",
            "suicide",
            "unconscious"
    );

    private static final String EMERGENCY_REPLY = """
            I understand this feels difficult right now.

            1. Sit upright and try to stay as calm as possible.
            2. Ask someone nearby to stay with you.
            3. Because breathing trouble can become serious, contact your local emergency services now.
            4. Avoid eating or drinking until help arrives.
            5. If you have chest pain, blue lips, fainting, or severe weakness, treat it as urgent.""";

    private final String geminiApiKey;
    private final String geminiModel;
    private final RestClient restClient;
    private final ObjectMapper objectMapper;

    public PublicHealthReplyService(
            @Value("${healthguide.gemini-api-key}") String geminiApiKey,
            @Value("${healthguide.gemini-model}") String geminiModel,
            RestClient.Builder restClientBuilder,
            ObjectMapper objectMapper
    ) {
        this.geminiApiKey = geminiApiKey;
        this.geminiModel = geminiModel;
        this.restClient = restClientBuilder.baseUrl("https://generativelanguage.googleapis.com").build();
        this.objectMapper = objectMapper;
    }

    public Reply buildReply(String message) {
        if (isEmergency(message)) {
            return new Reply(EMERGENCY_REPLY, List.of(new Source("Emergency escalation rule")), true);
        }

        if (geminiApiKey == null || geminiApiKey.isBlank() || "your_gemini_api_key_here".equals(geminiApiKey)) {
            return placeholderReply(message);
        }

        try {
            Map<String, Object> body = Map.of(
                    "contents", List.of(Map.of("parts", List.of(Map.of("text", prompt(message)))))
            );

            String response = restClient.post()
                    .uri("/v1beta/models/{model}:generateContent?key={key}", geminiModel, geminiApiKey)
                    .body(body)
                    .retrieve()
                    .body(String.class);

            String text = extractGeminiText(response);
            if (text == null || text.isBlank()) {
                return placeholderReply(message);
            }
            return new Reply(text.trim(), List.of(new Source("Gemini public health response")), false);
        } catch (Exception ex) {
            return placeholderReply(message);
        }
    }

    public boolean isEmergency(String message) {
        String text = message.toLowerCase(Locale.ROOT);
        return EMERGENCY_TERMS.stream().anyMatch(text::contains);
    }

    private Reply placeholderReply(String message) {
        String text = message.toLowerCase(Locale.ROOT);

        if (text.contains("flu") || text.contains("cold")) {
            return new Reply(
                    "General flu prevention includes annual vaccination, frequent handwashing, staying home when sick, covering coughs and sneezes, and improving indoor ventilation.",
                    List.of(new Source("Trusted public health knowledge base")),
                    false
            );
        }

        if (text.contains("dehydration")) {
            return new Reply(
                    "Common dehydration signs can include thirst, dry mouth, darker urine, dizziness, fatigue, and urinating less often. Severe weakness, confusion, fainting, or very little urination should be checked urgently.",
                    List.of(new Source("Trusted public health knowledge base")),
                    false
            );
        }

        return new Reply(
                "I can help with general public healthcare information. For personal symptoms, diagnosis, or treatment decisions, please speak with a qualified healthcare professional.",
                List.of(new Source("Approved public health knowledge base")),
                false
        );
    }

    private String extractGeminiText(String response) throws Exception {
        JsonNode root = objectMapper.readTree(response);
        return root.path("candidates").path(0).path("content").path("parts").path(0).path("text").asText(null);
    }

    private String prompt(String message) {
        return """
                You are HealthGuide AI, a public health information assistant.

                Rules:
                - Give only general public health education.
                - Do not diagnose, prescribe medicine, or replace a doctor.
                - Encourage a qualified healthcare professional for personal symptoms or treatment decisions.
                - If symptoms may be urgent, tell the user to contact local emergency services immediately.
                - Keep the answer short, professional, and easy for a normal user to understand.
                - Use simple step-by-step points with numbers.
                - Do not write long paragraphs.
                - Do not use markdown bold text.
                - For non-emergency symptom questions, answer in 4 to 6 short points.
                - Keep the full answer under 130 words unless the user asks for more detail.

                User question:
                %s
                """.formatted(message);
    }

    public record Reply(String text, List<Source> sources, boolean emergency) {
    }
}
