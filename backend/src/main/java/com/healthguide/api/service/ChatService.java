package com.healthguide.api.service;

import com.healthguide.api.dto.ChatRequest;
import com.healthguide.api.dto.ChatResponse;
import com.healthguide.api.dto.MessageRead;
import com.healthguide.api.dto.SessionRead;
import com.healthguide.api.dto.SessionSummary;
import com.healthguide.api.dto.SessionUpdate;
import com.healthguide.api.entity.ChatMessage;
import com.healthguide.api.entity.ChatSession;
import com.healthguide.api.entity.User;
import com.healthguide.api.exception.ApiException;
import com.healthguide.api.repository.ChatMessageRepository;
import com.healthguide.api.repository.ChatSessionRepository;
import java.util.Comparator;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ChatService {
    private final ChatSessionRepository sessionRepository;
    private final ChatMessageRepository messageRepository;
    private final PublicHealthReplyService replyService;

    public ChatService(
            ChatSessionRepository sessionRepository,
            ChatMessageRepository messageRepository,
            PublicHealthReplyService replyService
    ) {
        this.sessionRepository = sessionRepository;
        this.messageRepository = messageRepository;
        this.replyService = replyService;
    }

    @Transactional
    public ChatResponse createReply(ChatRequest request, User user) {
        ChatSession session = findOrCreateSession(request, user);

        ChatMessage userMessage = new ChatMessage();
        userMessage.setSession(session);
        userMessage.setRole("user");
        userMessage.setContent(request.message());
        messageRepository.save(userMessage);

        PublicHealthReplyService.Reply reply = replyService.buildReply(request.message());

        ChatMessage assistantMessage = new ChatMessage();
        assistantMessage.setSession(session);
        assistantMessage.setRole("assistant");
        assistantMessage.setContent(reply.text());
        messageRepository.save(assistantMessage);

        return new ChatResponse(
                session.getId(),
                reply.text(),
                reply.sources(),
                PublicHealthReplyService.SAFETY_NOTICE,
                reply.emergency()
        );
    }

    @Transactional(readOnly = true)
    public List<SessionSummary> listSessions(User user) {
        return sessionRepository.findTop30ByUser_IdOrderByCreatedAtDesc(user.getId())
                .stream()
                .map(this::toSummary)
                .toList();
    }

    @Transactional(readOnly = true)
    public SessionRead getSession(String sessionId, User user) {
        ChatSession session = sessionRepository.findWithMessagesByIdAndUser_Id(sessionId, user.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Chat session not found"));

        List<MessageRead> messages = session.getMessages()
                .stream()
                .sorted(Comparator.comparing(ChatMessage::getCreatedAt))
                .map(message -> new MessageRead(message.getId(), message.getRole(), message.getContent(), message.getCreatedAt()))
                .toList();

        return new SessionRead(session.getId(), session.getTitle(), session.getCreatedAt(), session.getUpdatedAt(), messages);
    }

    @Transactional
    public SessionSummary updateSession(String sessionId, SessionUpdate request, User user) {
        ChatSession session = sessionRepository.findByIdAndUser_Id(sessionId, user.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Chat session not found"));
        session.setTitle(request.title().trim());
        return toSummary(session);
    }

    @Transactional
    public void deleteSession(String sessionId, User user) {
        ChatSession session = sessionRepository.findByIdAndUser_Id(sessionId, user.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Chat session not found"));
        sessionRepository.delete(session);
    }

    private ChatSession findOrCreateSession(ChatRequest request, User user) {
        if (request.sessionId() != null && !request.sessionId().isBlank()) {
            return sessionRepository.findByIdAndUser_Id(request.sessionId(), user.getId())
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Chat session not found"));
        }

        ChatSession session = new ChatSession();
        session.setTitle(request.message().substring(0, Math.min(request.message().length(), 120)));
        session.setUser(user);
        return sessionRepository.save(session);
    }

    private SessionSummary toSummary(ChatSession session) {
        return new SessionSummary(session.getId(), session.getTitle(), session.getCreatedAt(), session.getUpdatedAt());
    }
}
