package com.classroomplus.backend.repositories;

import com.classroomplus.backend.models.ChatMessage;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List;

public interface ChatMessageRepository extends MongoRepository<ChatMessage, String> {
    List<ChatMessage> findByCourseIdAndSenderEmailAndReceiverEmailOrCourseIdAndSenderEmailAndReceiverEmail(
        String courseId1, String sender1, String receiver1,
        String courseId2, String sender2, String receiver2
    );
    
    // Simpler query for direct course-wide historical viewing
    List<ChatMessage> findByCourseId(String courseId);
    
    // For global message notifications
    List<ChatMessage> findByReceiverEmail(String receiverEmail);
}
