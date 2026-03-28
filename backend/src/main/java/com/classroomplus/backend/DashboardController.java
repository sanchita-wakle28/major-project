package com.classroomplus.backend;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/dashboard")
@CrossOrigin(origins = "http://localhost:5173", allowCredentials = "true")
public class DashboardController {

    @Autowired
    private GoogleApiService googleApiService;

    // Get all courses
    @GetMapping("/courses")
    public Object getCourses(HttpServletRequest request) {
        try {
            return googleApiService.getUserCourses(request);
        } catch (Exception e) {
            e.printStackTrace();
            return "Error fetching courses";
        }
    }

    // Get announcements with files
    @GetMapping("/announcements/{courseId}")
    public List<Map<String,Object>> getAnnouncements(
            HttpServletRequest request,
            @PathVariable String courseId) throws Exception {

        return googleApiService.getAnnouncementsWithFiles(request, courseId);
    }

    // Get assignments with files
    @GetMapping("/assignments/{courseId}")
    public List<Map<String,Object>> getAssignments(
            HttpServletRequest request,
            @PathVariable String courseId) throws Exception {

        return googleApiService.getAssignmentsWithFiles(request, courseId);
    }

}