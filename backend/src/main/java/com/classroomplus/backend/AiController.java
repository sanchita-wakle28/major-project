package com.classroomplus.backend;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import jakarta.servlet.http.HttpServletRequest;

import com.google.api.client.auth.oauth2.Credential;
import java.util.List;
import java.util.ArrayList;

@RestController
@RequestMapping("/api/ai")
@CrossOrigin(origins = "http://localhost:5173", allowCredentials = "true")
public class AiController {

    @Autowired
    private AiService aiService;

    @Autowired
    private GoogleApiService googleApiService;

    @GetMapping("/version")
    public String getVersion() {
        return "AI_BUILD_V3_ADVANCED";
    }

    @PostMapping("/generate-quiz")
    public ResponseEntity<String> generateQuiz(@RequestParam("file") MultipartFile file) {
        try {
            return ResponseEntity.ok(aiService.generateQuizFromFile(file));
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).body("[]");
        }
    }

    @PostMapping("/generate-quiz-from-drive")
    public ResponseEntity<String> generateQuizFromDrive(
            @RequestParam("fileId") String fileId,
            @RequestParam("fileName") String fileName,
            HttpServletRequest request) {
        try {
            byte[] bytes = googleApiService.downloadDriveFile(request, fileId);
            return ResponseEntity.ok(aiService.generateQuizFromBytes(bytes, fileName));
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).body("[]");
        }
    }

    @PostMapping("/generate-quiz-advanced")
    public ResponseEntity<String> generateAdvancedQuiz(
            @RequestParam(value = "files", required = false) List<MultipartFile> files,
            @RequestParam(value = "fileIds", required = false) List<String> fileIds,
            @RequestParam("difficulty") String difficulty,
            @RequestParam("count") int count,
            HttpServletRequest request) {
        try {
            List<String> contents = new ArrayList<>();
            
            // Process local files
            if (files != null) {
                for (MultipartFile file : files) {
                    contents.add(aiService.extractText(file.getBytes(), file.getOriginalFilename()));
                }
            }
            
            // Process Drive files in parallel to prevent timeouts
            if (fileIds != null && !fileIds.isEmpty()) {
                System.out.println("DEBUG: Processing " + fileIds.size() + " Drive files in parallel with shared credentials...");
                
                // We must get the credential on the main request thread before starting background threads
                final Credential credential = googleApiService.getCredential(request);
                
                List<String> driveContents = fileIds.parallelStream().map(fileId -> {
                    try {
                        byte[] bytes = googleApiService.downloadDriveFileWithCredential(credential, fileId);
                        return aiService.extractText(bytes, "course_file.pdf");
                    } catch (Exception e) {
                        System.err.println("FAILED to process Drive file " + fileId + ": " + e.getMessage());
                        return ""; // Skip failed files
                    }
                }).filter(content -> content != null && !content.isEmpty())
                  .toList();
                
                contents.addAll(driveContents);
            }
            
            return ResponseEntity.ok(aiService.generateAdvancedQuiz(contents, difficulty, count));
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).body("[]");
        }
    }

    @PostMapping("/simplify")
    public ResponseEntity<String> simplifyContent(@RequestBody String text) {
        try {
            return ResponseEntity.ok(aiService.simplifyText(text));
        } catch (Exception e) {
            return ResponseEntity.status(500).body("Error: " + e.getMessage());
        }
    }
}
