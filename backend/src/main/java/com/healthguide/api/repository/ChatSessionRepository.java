package com.healthguide.api.repository;

import com.healthguide.api.entity.ChatSession;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ChatSessionRepository extends JpaRepository<ChatSession, String> {
    List<ChatSession> findTop30ByUser_IdOrderByCreatedAtDesc(String userId);

    Optional<ChatSession> findByIdAndUser_Id(String id, String userId);

    @EntityGraph(attributePaths = "messages")
    Optional<ChatSession> findWithMessagesByIdAndUser_Id(String id, String userId);
}
