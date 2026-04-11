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
            
            // Process Drive files sequentially to prevent Rate Limit (403/429) errors from Google Drive API
            if (fileIds != null && !fileIds.isEmpty()) {
                System.out.println("DEBUG: Processing " + fileIds.size() + " Drive files sequentially...");
                
                final Credential credential = googleApiService.getCredential(request);
                
                for (String fileId : fileIds) {
                    try {
                        // We fetch the filename first to use proper parsers
                        String fetchedName = googleApiService.getDriveFileName(credential, fileId);
                        byte[] bytes = googleApiService.downloadDriveFileWithCredential(credential, fileId);
                        String extracted = aiService.extractText(bytes, fetchedName != null ? fetchedName : "course_file.pdf");
                        System.out.println("DEBUG: Extracted " + (extracted!=null ? extracted.length() : 0) + " chars from Drive file: " + fetchedName);
                        if (extracted != null && !extracted.trim().isEmpty()) {
                            contents.add(extracted);
                        }
                    } catch (Exception e) {
                        System.err.println("FAILED to process Drive file " + fileId + ": " + e.getMessage());
                        // skip failed file
                    }
                }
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
