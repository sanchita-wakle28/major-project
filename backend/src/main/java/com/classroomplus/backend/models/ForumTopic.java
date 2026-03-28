package com.classroomplus.backend.models;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Document(collection = "forum_topics")
public class ForumTopic {
    @Id
    private String id;
    private String courseId;
    private String authorName;
    private String authorEmail;
    private String title;
    private String content;
    private LocalDateTime createdAt;
    private List<ForumReply> replies = new ArrayList<>();

    public static class ForumReply {
        private String authorName;
        private String authorEmail;
        private String content;
        private LocalDateTime createdAt;

        public ForumReply() { this.createdAt = LocalDateTime.now(); }
        public ForumReply(String authorName, String authorEmail, String content) {
            this.authorName = authorName;
            this.authorEmail = authorEmail;
            this.content = content;
            this.createdAt = LocalDateTime.now();
        }

        // Getters and Setters
        public String getAuthorName() { return authorName; }
        public void setAuthorName(String authorName) { this.authorName = authorName; }
        public String getAuthorEmail() { return authorEmail; }
        public void setAuthorEmail(String authorEmail) { this.authorEmail = authorEmail; }
        public String getContent() { return content; }
        public void setContent(String content) { this.content = content; }
        public LocalDateTime getCreatedAt() { return createdAt; }
        public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    }

    public ForumTopic() {
        this.createdAt = LocalDateTime.now();
    }

    public ForumTopic(String courseId, String authorName, String authorEmail, String title, String content) {
        this.courseId = courseId;
        this.authorName = authorName;
        this.authorEmail = authorEmail;
        this.title = title;
        this.content = content;
        this.createdAt = LocalDateTime.now();
    }

    // Getters and Setters
    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getCourseId() { return courseId; }
    public void setCourseId(String courseId) { this.courseId = courseId; }
    public String getAuthorName() { return authorName; }
    public void setAuthorName(String authorName) { this.authorName = authorName; }
    public String getAuthorEmail() { return authorEmail; }
    public void setAuthorEmail(String authorEmail) { this.authorEmail = authorEmail; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public List<ForumReply> getReplies() { return replies; }
    public void setReplies(List<ForumReply> replies) { this.replies = replies; }
}
