package com.healthguide.api.controller;

import com.healthguide.api.dto.ChatRequest;
import com.healthguide.api.dto.ChatResponse;
import com.healthguide.api.dto.SessionRead;
import com.healthguide.api.dto.SessionSummary;
import com.healthguide.api.dto.SessionUpdate;
import com.healthguide.api.entity.User;
import com.healthguide.api.service.AuthService;
import com.healthguide.api.service.ChatService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class ChatController {
    private final ChatService chatService;
    private final AuthService authService;

    public ChatController(ChatService chatService, AuthService authService) {
        this.chatService = chatService;
        this.authService = authService;
    }

    @PostMapping("/chat")
    public ChatResponse chat(
            @Valid @RequestBody ChatRequest request,
            @RequestHeader(name = "Authorization", required = false) String authorizationHeader
    ) {
        User user = authService.requireUser(authorizationHeader);
        return chatService.createReply(request, user);
    }

    @GetMapping("/sessions")
    public List<SessionSummary> sessions(@RequestHeader(name = "Authorization", required = false) String authorizationHeader) {
        User user = authService.requireUser(authorizationHeader);
        return chatService.listSessions(user);
    }

    @GetMapping("/sessions/{sessionId}")
    public SessionRead session(
            @PathVariable String sessionId,
            @RequestHeader(name = "Authorization", required = false) String authorizationHeader
    ) {
        User user = authService.requireUser(authorizationHeader);
        return chatService.getSession(sessionId, user);
    }

    @PatchMapping("/sessions/{sessionId}")
    public SessionSummary updateSession(
            @PathVariable String sessionId,
            @Valid @RequestBody SessionUpdate request,
            @RequestHeader(name = "Authorization", required = false) String authorizationHeader
    ) {
        User user = authService.requireUser(authorizationHeader);
        return chatService.updateSession(sessionId, request, user);
    }

    @DeleteMapping("/sessions/{sessionId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteSession(
            @PathVariable String sessionId,
            @RequestHeader(name = "Authorization", required = false) String authorizationHeader
    ) {
        User user = authService.requireUser(authorizationHeader);
        chatService.deleteSession(sessionId, user);
    }
}
