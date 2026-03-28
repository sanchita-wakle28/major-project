package com.classroomplus.backend;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.io.RandomAccessReadBuffer;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.apache.poi.xwpf.extractor.XWPFWordExtractor;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.multipart.MultipartFile;

import java.util.concurrent.CompletableFuture;
import java.util.stream.Collectors;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.HashMap;
import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

@Service
public class AiService {

    @Value("${gemini.api.key:AIzaSyBWSAr_M2NBgaF04VScnnIrLrKzi-GY64A}")
    private String geminiApiKey;

    @Value("${gemini.api.url:https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent}")
    private String geminiApiUrl;

    public String generateQuizFromFile(MultipartFile file) throws Exception {
        return generateQuizFromBytes(file.getBytes(), file.getOriginalFilename());
    }

    public String generateQuizFromBytes(byte[] bytes, String fileName) throws Exception {
        String content = extractText(bytes, fileName);
        if (content == null || content.trim().length() < 20) {
            return "[{\"question\": \"Error: Document content is too short or empty.\", \"options\": [\"Retry with more text\", \"Check file\", \"Wait\", \"Skip\"], \"correct\": 0}]";
        }
        // Truncate to ~3000 chars to stay within free tier token limits
        if (content.length() > 3000) {
            content = content.substring(0, 3000);
        }
        return callGemini(content, "quiz");
    }

    public String generateAdvancedQuiz(List<String> contents, String difficulty, int count) {
        StringBuilder fullContent = new StringBuilder();
        for (String c : contents) {
            if (c != null) fullContent.append(c).append("\n\n");
        }
        
        String finalContent = fullContent.toString();
        if (finalContent.trim().length() < 20) {
            return "[{\"question\": \"Error: Combined document content is too short.\", \"options\": [\"Retry\", \"Check files\", \"Add more text\", \"Skip\"], \"correct\": 0}]";
        }
        
        // Final content can now be up to 16,000 chars for 4 chunks of 4k each
        if (finalContent.length() > 16000) {
            finalContent = finalContent.substring(0, 16000);
        }

        // --- NEW DYNAMIC CHUNKING STRATEGY ---
        // Dynamically adjust chunks to preserve quota (Limit: 20 req/day)
        int numChunks = 1;
        if (finalContent.length() > 12000) numChunks = 4;
        else if (finalContent.length() > 8000) numChunks = 3;
        else if (finalContent.length() > 4000) numChunks = 2;
        
        int chunkSize = (int) Math.ceil((double) finalContent.length() / numChunks);
        int questionsPerChunk = Math.max(1, count / numChunks);

        System.out.println("QUADRANT GEN: Launching 4 parallel AI requests for " + finalContent.length() + " chars...");

        List<CompletableFuture<String>> futures = new ArrayList<>();
        for (int i = 0; i < numChunks; i++) {
            int start = i * chunkSize;
            int end = Math.min(start + chunkSize, finalContent.length());
            if (start >= end) continue;

            final String chunkText = finalContent.substring(start, end);
            final String prompt = String.format(
                "Generate exactly %d MCQ quiz questions at '%s' difficulty level based on this SPECIFIC segment of course content. " +
                "Return RAW JSON ONLY. Format: [{\"question\": \"...\", \"options\": [\"...\"], \"correct\": index}].",
                questionsPerChunk, difficulty
            );

            futures.add(CompletableFuture.supplyAsync(() -> executeGeminiCall(chunkText, prompt, "quiz")));
        }

        // Wait for all quadrants to finish
        CompletableFuture.allOf(futures.toArray(new CompletableFuture[0])).join();

        // Assemble the Master Quiz
        List<String> allResults = futures.stream()
                .map(f -> f.join())
                .filter(res -> res != null && res.startsWith("["))
                .collect(Collectors.toList());

        StringBuilder finalJson = new StringBuilder("[");
        boolean first = true;
        for (String res : allResults) {
            // Strip brackets [ ]
            String inner = res.trim();
            if (inner.startsWith("[") && inner.endsWith("]")) {
                inner = inner.substring(1, inner.length() - 1);
            }
            if (!inner.isEmpty()) {
                if (!first) finalJson.append(",");
                finalJson.append(inner);
                first = false;
            }
        }
        finalJson.append("]");

        return finalJson.toString();
    }

    public String simplifyText(String content) {
        return callGemini(content, "simplify");
    }

    public String extractText(byte[] bytes, String fileName) throws Exception {
        String name = fileName != null ? fileName.toLowerCase() : "";
        
        try {
            if (name.endsWith(".pdf") || (bytes.length > 4 && bytes[0] == 0x25 && bytes[1] == 0x50 && bytes[2] == 0x44 && bytes[3] == 0x46)) {
                try (RandomAccessReadBuffer buffer = new RandomAccessReadBuffer(bytes);
                     PDDocument document = Loader.loadPDF(buffer)) {
                    return new PDFTextStripper().getText(document);
                }
            } else if (name.endsWith(".docx")) {
                try (InputStream is = new ByteArrayInputStream(bytes);
                     XWPFDocument document = new XWPFDocument(is);
                     XWPFWordExtractor extractor = new XWPFWordExtractor(document)) {
                    return extractor.getText();
                }
            } else {
                return new String(bytes, StandardCharsets.UTF_8);
            }
        } catch (Exception e) {
            System.err.println("Text extraction failed for " + name + ": " + e.getMessage());
            return "";
        }
    }

    private String callGemini(String text, String mode) {
        String systemPrompt = "quiz".equals(mode) ? 
            "Generate exactly 5 MCQ quiz questions in RAW JSON format ONLY. Do NOT include markdown code blocks like ```json. " +
            "Format: [{\"question\": \"...\", \"options\": [\"...\"], \"correct\": index}]." :
            "Simplify this text for a 12-year old.";
        return executeGeminiCall(text, systemPrompt, mode);
    }

    private String executeGeminiCall(String text, String systemPrompt, String mode) {
        int maxRetries = 3;
        String currentText = text;
        
        for (int attempt = 1; attempt <= maxRetries; attempt++) {
            try {
                return performGeminiRequest(currentText, systemPrompt, mode);
            } catch (Exception e) {
                String errorMsg = e.getMessage() != null ? e.getMessage() : "";
                boolean isServiceUnavailable = errorMsg.contains("503") || errorMsg.contains("Service Unavailable") || errorMsg.contains("high demand");
                boolean isRateLimited = errorMsg.contains("429") || errorMsg.contains("Quota exceeded") || errorMsg.contains("Too Many Requests");
                
                if ((isServiceUnavailable || isRateLimited) && attempt < maxRetries) {
                    int waitSec = isRateLimited ? (attempt * 5) : (attempt * 2);
                    System.err.println("Gemini API Error (" + (isRateLimited ? "429 Rate Limit" : "503 Busy") + "). Attempt " + attempt + " failed. Retrying in " + waitSec + "s...");
                    try { 
                        Thread.sleep(waitSec * 1000); 
                        // If rate limited, don't reduce context yet, just wait.
                        // If 503, reduce context on attempt 2+
                        if (isServiceUnavailable && attempt >= 2 && currentText.length() > 2000) {
                            currentText = currentText.substring(0, currentText.length() / 2);
                            System.out.println("RETRY STRATEGY: Reducing text context by 50% to bypass 503 limits.");
                        }
                    } catch (InterruptedException ie) { Thread.currentThread().interrupt(); break; }
                } else {
                    System.err.println("Gemini API Final Error: " + errorMsg);
                    if ("quiz".equals(mode)) {
                        String userMsg = isRateLimited ? 
                            "API Quota Exceeded (20 per day). Please wait about 30 seconds before trying again, or try tomorrow." :
                            errorMsg.replace("\"", "'");
                        return "[{\"question\": \"AI Error: " + userMsg + "\", \"options\": [\"Retry\", \"Wait\", \"Check Key\", \"Skip\"], \"correct\": 0}]";
                    }
                    return "Error: " + errorMsg;
                }
            }
        }
        return "quiz".equals(mode) ? "[]" : "No response after retries";
    }

    private String performGeminiRequest(String text, String systemPrompt, String mode) throws Exception {
        RestTemplate restTemplate = new RestTemplate();
        String url = geminiApiUrl + "?key=" + geminiApiKey;

        Map<String, Object> requestBody = new HashMap<>();
        Map<String, Object> parts = new HashMap<>();
        parts.put("text", systemPrompt + "\n\nText:\n" + text);
        
        Map<String, Object> contentsArr = new HashMap<>();
        contentsArr.put("parts", List.of(parts));
        requestBody.put("contents", List.of(contentsArr));

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        
        System.out.println("Calling Gemini API (" + mode + ")... Context Length: " + text.length());
        Map<String, Object> response = restTemplate.postForObject(url, new HttpEntity<>(requestBody, headers), Map.class);
        
        if (response == null || !response.containsKey("candidates")) {
             throw new Exception("Empty or invalid response from Gemini");
        }

        List<Map<String, Object>> candidates = (List<Map<String, Object>>) response.get("candidates");
        if (candidates != null && !candidates.isEmpty()) {
            Map<String, Object> contentMap = (Map<String, Object>) candidates.get(0).get("content");
            List<Map<String, Object>> resParts = (List<Map<String, Object>>) contentMap.get("parts");
            String generatedText = (String) resParts.get(0).get("text");
            
            System.out.println("Gemini Raw Response: " + generatedText);

            if ("quiz".equals(mode)) {
                String cleaned = generatedText.replaceAll("(?s)```json\\s*", "").replaceAll("(?s)```\\s*", "").trim();
                int start = cleaned.indexOf("[");
                int end = cleaned.lastIndexOf("]");
                if (start != -1 && end != -1) {
                    return cleaned.substring(start, end + 1);
                }
                return "[]";
            }
            return generatedText.trim();
        }
        return "[]";
    }
}
