package com.classroomplus.backend;

import com.classroomplus.backend.models.ChatMessage;
import com.classroomplus.backend.models.ForumTopic;
import com.classroomplus.backend.models.User;
import com.classroomplus.backend.repositories.ChatMessageRepository;
import com.classroomplus.backend.repositories.ForumTopicRepository;
import com.classroomplus.backend.repositories.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.Arrays;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.HashMap;
import java.util.UUID;

@RestController
@RequestMapping("/api/communication")
public class CommunicationController {

    @Autowired
    private GoogleApiService googleApiService;

    @Autowired
    private ChatMessageRepository chatMessageRepository;

    @Autowired
    private ForumTopicRepository forumTopicRepository;

    @Autowired
    private UserRepository userRepository;

    // 1. Get real classmates from Google Classroom
    @GetMapping("/peers")
    public List<Map<String, String>> getPeers(HttpServletRequest request, @RequestParam String courseId) {
        try {
            System.out.println("DEBUG: Peer request for courseId: " + courseId);
            List<Map<String, String>> peers = googleApiService.getCourseStudents(request, courseId);
            System.out.println("DEBUG: Returning " + (peers != null ? peers.size() : 0) + " peers for course " + courseId);
            return peers;
        } catch (Exception e) {
            System.out.println("ERROR: Could not fetch peers for course " + courseId + ": " + e.getMessage());
            e.printStackTrace();
            return List.of(); 
        }
    }

    // DEBUG ENDPOINT: Insert a fake "NexUser" classmate for testing
    @PostMapping("/debug/add-test-peer")
    public Map<String, String> addTestPeer(@RequestParam String courseId, @RequestParam String name) {
        User testPeer = new User();
        testPeer.setEmail("testpeer-" + UUID.randomUUID().toString() + "@example.com");
        testPeer.setUsername(name);
        testPeer.setName(name);
        testPeer.setClassroomCourseIds(Arrays.asList(courseId));
        userRepository.save(testPeer);
        
        Map<String, String> response = new HashMap<>();
        response.put("message", "Test peer '" + name + "' added to course " + courseId);
        return response;
    }

    // 2. Get chat history between current user and a peer
    @GetMapping("/messages")
    public List<ChatMessage> getMessages(HttpServletRequest request, @RequestParam String courseId, @RequestParam String peerEmail) {
        HttpSession session = request.getSession(false);
        if (session == null || session.getAttribute("userEmail") == null) {
            System.out.println("GetMessages: No session found!");
            return List.of();
        }
        
        String myEmail = (String) session.getAttribute("userEmail");
        System.out.println("Fetching messages between " + myEmail + " and " + peerEmail);
        
        // Find messages where (Me -> Peer) OR (Peer -> Me)
        return chatMessageRepository.findByCourseIdAndSenderEmailAndReceiverEmailOrCourseIdAndSenderEmailAndReceiverEmail(
            courseId, myEmail, peerEmail,
            courseId, peerEmail, myEmail
        );
    }

    // New endpoint for global notification polling
    @GetMapping("/recent-messages")
    public List<ChatMessage> getRecentMessages(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session == null || session.getAttribute("userEmail") == null) return List.of();
        
        String myEmail = (String) session.getAttribute("userEmail");
        return chatMessageRepository.findByReceiverEmail(myEmail);
    }

    // 3. Send a message
    @PostMapping("/messages")
    public ChatMessage sendMessage(HttpServletRequest request, @RequestBody Map<String, String> body) {
        HttpSession session = request.getSession(false);
        if (session == null || session.getAttribute("userEmail") == null) return null;

        String myEmail = (String) session.getAttribute("userEmail");
        String peerEmail = body.get("peerEmail");
        String courseId = body.get("courseId");
        String content = body.get("content");
        
        System.out.println("Sending message from " + myEmail + " to " + peerEmail);

        ChatMessage msg = new ChatMessage(myEmail, peerEmail, courseId, content);
        return chatMessageRepository.save(msg);
    }

    // 4. Get forum topics
    @GetMapping("/forums")
    public List<ForumTopic> getForums(@RequestParam String courseId) {
        return forumTopicRepository.findByCourseId(courseId);
    }

    // New endpoint for global reply notification polling
    @GetMapping("/my-topics")
    public List<ForumTopic> getMyTopics(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session == null || session.getAttribute("userEmail") == null) return List.of();
        
        String myEmail = (String) session.getAttribute("userEmail");
        return forumTopicRepository.findByAuthorEmail(myEmail);
    }

    // 5. Create a forum topic
    @PostMapping("/forums")
    public ForumTopic createTopic(HttpServletRequest request, @RequestBody Map<String, String> body) {
        HttpSession session = request.getSession(false);
        if (session == null || session.getAttribute("userEmail") == null) {
            System.out.println("CreateTopic: No session!");
            return null;
        }

        String email = (String) session.getAttribute("userEmail");
        String name = body.getOrDefault("authorName", "Anonymous Student");
        System.out.println("Creating topic: " + body.get("title") + " by " + email);
        
        ForumTopic topic = new ForumTopic(
            body.get("courseId"),
            name,
            email,
            body.get("title"),
            body.get("content")
        );
        return forumTopicRepository.save(topic);
    }

    // 6. Post a reply
    @PostMapping("/forums/{topicId}/reply")
    public ForumTopic postReply(HttpServletRequest request, @PathVariable String topicId, @RequestBody Map<String, String> body) {
        HttpSession session = request.getSession(false);
        if (session == null || session.getAttribute("userEmail") == null) return null;

        String email = (String) session.getAttribute("userEmail");
        String name = body.getOrDefault("authorName", "Anonymous Student");
        System.out.println("Posting reply to topic " + topicId + " by " + email);
        
        ForumTopic topic = forumTopicRepository.findById(topicId).orElse(null);
        if (topic != null) {
            ForumTopic.ForumReply reply = new ForumTopic.ForumReply(name, email, body.get("content"));
            topic.getReplies().add(reply);
            return forumTopicRepository.save(topic);
        }
        return null;
    }

    // DEBUG ENDPOINT: List all users in MongoDB
    @GetMapping("/debug/list-users")
    public List<Map<String, String>> listMockUsers() {
        List<User> allUsers = userRepository.findAll();
        List<Map<String, String>> result = new ArrayList<>();
        for (User u : allUsers) {
            Map<String, String> m = new HashMap<>();
            m.put("email", u.getEmail());
            m.put("username", u.getUsername());
            m.put("coursesCount", String.valueOf(u.getClassroomCourseIds() != null ? u.getClassroomCourseIds().size() : 0));
            result.add(m);
        }
        return result;
    }
}
