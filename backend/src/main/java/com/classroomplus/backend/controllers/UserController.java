package com.classroomplus.backend.controllers;

import com.classroomplus.backend.models.User;
import com.classroomplus.backend.repositories.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/users")
@CrossOrigin(origins = "http://localhost:5173", allowCredentials = "true")
public class UserController {

    @Autowired
    private UserRepository userRepository;

    // Get all users (Leaderboard)
    @GetMapping("/all")
    public List<User> getAllUsers() {
        return userRepository.findAll();
    }

    // Get a specific user by ID
    @GetMapping("/{id}")
    public ResponseEntity<User> getUserById(@PathVariable String id) {
        Optional<User> user = userRepository.findById(id);
        return user.map(ResponseEntity::ok)
                   .orElseGet(() -> ResponseEntity.notFound().build());
    }

    // Check if user exists by email, or get user accounts
    @GetMapping
    public ResponseEntity<List<User>> getUsersByEmail(@RequestParam String email) {
        // Just return all users matching email (usually 1)
        Optional<User> user = userRepository.findByEmail(email);
        return user.map(value -> ResponseEntity.ok(List.of(value)))
                   .orElseGet(() -> ResponseEntity.ok(List.of()));
    }

    // Create a new user (Register)
    @PostMapping("/register")
    public ResponseEntity<?> registerUser(@RequestBody User newUser) {
        if (userRepository.existsByEmail(newUser.getEmail())) {
            return ResponseEntity.badRequest().body(Map.of("error", "Email already registered"));
        }
        if (userRepository.existsByUsername(newUser.getUsername())) {
            return ResponseEntity.badRequest().body(Map.of("error", "Username already taken"));
        }
        User savedUser = userRepository.save(newUser);
        return ResponseEntity.ok(savedUser);
    }

    // Update user details (XP, Level, Tasks)
    @PatchMapping("/{id}")
    public ResponseEntity<?> updateUser(@PathVariable String id, @RequestBody User updates) {
        Optional<User> existingUserOpt = userRepository.findById(id);
        if (existingUserOpt.isPresent()) {
            User existing = existingUserOpt.get();
            
            // Map updates gracefully. Only update fields that were actually passed.
            // For simplicity, we just use brute force getters for commonly updated fields.
            if(updates.getXp() > 0 || updates.getLevel() > 1) { // Basic check if XP was updated explicitly
                existing.setXp(updates.getXp());
                existing.setLevel(updates.getLevel());
            }
            if(updates.getCompletedTasks() > 0) existing.setCompletedTasks(updates.getCompletedTasks());
            if(updates.getPomodoroSessions() > 0) existing.setPomodoroSessions(updates.getPomodoroSessions());
            if(updates.getCurrentStreak() > 0) existing.setCurrentStreak(updates.getCurrentStreak());
            if(updates.getLongestStreak() > 0) existing.setLongestStreak(updates.getLongestStreak());
            if(updates.getTotalStudyMinutes() > 0) existing.setTotalStudyMinutes(updates.getTotalStudyMinutes());
            
            if(updates.getNightOwlSessions() > 0) existing.setNightOwlSessions(updates.getNightOwlSessions());
            if(updates.getEarlyBirdSessions() > 0) existing.setEarlyBirdSessions(updates.getEarlyBirdSessions());
            if(updates.getConsecutiveNightOwlDays() > 0) existing.setConsecutiveNightOwlDays(updates.getConsecutiveNightOwlDays());
            if(updates.getConsecutiveEarlyBirdDays() > 0) existing.setConsecutiveEarlyBirdDays(updates.getConsecutiveEarlyBirdDays());

            if(updates.getBadges() != null && !updates.getBadges().equals("[]")) existing.setBadges(updates.getBadges());
            if(updates.getTasks() != null) existing.setTasks(updates.getTasks());
            if(updates.getDailyData() != null) existing.setDailyData(updates.getDailyData());
            if(updates.getWeeklyData() != null) existing.setWeeklyData(updates.getWeeklyData());
            if(updates.getStreakCalendar() != null) existing.setStreakCalendar(updates.getStreakCalendar());
            if(updates.getPenaltyHistory() != null) existing.setPenaltyHistory(updates.getPenaltyHistory());
            if(updates.getLastLoginDate() != null) existing.setLastLoginDate(updates.getLastLoginDate());
            
            userRepository.save(existing);
            return ResponseEntity.ok(existing);
        }
        return ResponseEntity.notFound().build();
    }

    // Delete a user account completely
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteUser(@PathVariable String id) {
        if (userRepository.existsById(id)) {
            userRepository.deleteById(id);
            return ResponseEntity.ok().build();
        }
        return ResponseEntity.notFound().build();
    }

    // Login mock equivalent
    @PostMapping("/login")
    public ResponseEntity<?> loginUser(@RequestBody Map<String, String> credentials) {
        String email = credentials.get("email");
        String password = credentials.get("password");
        
        Optional<User> userOpt = userRepository.findByEmail(email);
        if(userOpt.isPresent()) {
            User user = userOpt.get();
            if(user.getPassword().equals(password)) {
                return ResponseEntity.ok(user);
            } else {
                return ResponseEntity.badRequest().body(Map.of("error", "Incorrect password"));
            }
        }
        return ResponseEntity.badRequest().body(Map.of("error", "User not found"));
    }
}
