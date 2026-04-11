package com.classroomplus.backend.repositories;

import com.classroomplus.backend.models.ForumTopic;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List;

public interface ForumTopicRepository extends MongoRepository<ForumTopic, String> {
    List<ForumTopic> findByCourseId(String courseId);
    List<ForumTopic> findByAuthorEmail(String authorEmail);
}
