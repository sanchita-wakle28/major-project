package com.classroomplus.backend.models;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Document(collection = "users")
public class User {

    @Id
    private String id;

    private String email;
    private String username;
    private String password;

    private String name;
    private String avatar;
    
    private int xp = 0;
    private int level = 1;
    
    private int completedTasks = 0;
    private int pomodoroSessions = 0;
    
    private String badges = "[]"; 
    private String tasks = "[]";
    private String dailyData = "[]";
    private String weeklyData = "[]";
    private String streakCalendar = "[]";
    private String penaltyHistory = "[]";

    private List<String> classroomCourseIds = new ArrayList<>();

    private int currentStreak = 0;
    private int longestStreak = 0;
    private int totalStudyMinutes = 0;
    private int nightOwlSessions = 0;
    private int earlyBirdSessions = 0;
    private int consecutiveNightOwlDays = 0;
    private int consecutiveEarlyBirdDays = 0;

    private LocalDateTime createdAt = LocalDateTime.now();
    private String lastLoginDate;
    private int usernameChangeCount = 0;

    public User() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }

    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getAvatar() { return avatar; }
    public void setAvatar(String avatar) { this.avatar = avatar; }

    public int getXp() { return xp; }
    public void setXp(int xp) { this.xp = xp; }

    public int getLevel() { return level; }
    public void setLevel(int level) { this.level = level; }

    public int getCompletedTasks() { return completedTasks; }
    public void setCompletedTasks(int completedTasks) { this.completedTasks = completedTasks; }

    public int getPomodoroSessions() { return pomodoroSessions; }
    public void setPomodoroSessions(int pomodoroSessions) { this.pomodoroSessions = pomodoroSessions; }

    public String getBadges() { return badges; }
    public void setBadges(String badges) { this.badges = badges; }

    public String getTasks() { return tasks; }
    public void setTasks(String tasks) { this.tasks = tasks; }

    public String getDailyData() { return dailyData; }
    public void setDailyData(String dailyData) { this.dailyData = dailyData; }

    public String getWeeklyData() { return weeklyData; }
    public void setWeeklyData(String weeklyData) { this.weeklyData = weeklyData; }

    public String getStreakCalendar() { return streakCalendar; }
    public void setStreakCalendar(String streakCalendar) { this.streakCalendar = streakCalendar; }

    public String getPenaltyHistory() { return penaltyHistory; }
    public void setPenaltyHistory(String penaltyHistory) { this.penaltyHistory = penaltyHistory; }

    public int getCurrentStreak() { return currentStreak; }
    public void setCurrentStreak(int currentStreak) { this.currentStreak = currentStreak; }

    public int getLongestStreak() { return longestStreak; }
    public void setLongestStreak(int longestStreak) { this.longestStreak = longestStreak; }

    public int getTotalStudyMinutes() { return totalStudyMinutes; }
    public void setTotalStudyMinutes(int totalStudyMinutes) { this.totalStudyMinutes = totalStudyMinutes; }

    public int getNightOwlSessions() { return nightOwlSessions; }
    public void setNightOwlSessions(int nightOwlSessions) { this.nightOwlSessions = nightOwlSessions; }

    public int getEarlyBirdSessions() { return earlyBirdSessions; }
    public void setEarlyBirdSessions(int earlyBirdSessions) { this.earlyBirdSessions = earlyBirdSessions; }

    public int getConsecutiveNightOwlDays() { return consecutiveNightOwlDays; }
    public void setConsecutiveNightOwlDays(int consecutiveNightOwlDays) { this.consecutiveNightOwlDays = consecutiveNightOwlDays; }

    public int getConsecutiveEarlyBirdDays() { return consecutiveEarlyBirdDays; }
    public void setConsecutiveEarlyBirdDays(int consecutiveEarlyBirdDays) { this.consecutiveEarlyBirdDays = consecutiveEarlyBirdDays; }

    public List<String> getClassroomCourseIds() { return classroomCourseIds; }
    public void setClassroomCourseIds(List<String> classroomCourseIds) { this.classroomCourseIds = classroomCourseIds; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public String getLastLoginDate() { return lastLoginDate; }
    public void setLastLoginDate(String lastLoginDate) { this.lastLoginDate = lastLoginDate; }

    public int getUsernameChangeCount() { return usernameChangeCount; }
    public void setUsernameChangeCount(int usernameChangeCount) { this.usernameChangeCount = usernameChangeCount; }
}
