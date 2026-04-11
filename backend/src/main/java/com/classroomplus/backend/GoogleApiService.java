package com.classroomplus.backend;

import com.google.api.client.auth.oauth2.Credential;
import com.google.api.client.googleapis.javanet.GoogleNetHttpTransport;
import com.google.api.client.json.JsonFactory;
import com.google.api.client.json.gson.GsonFactory;
import com.google.api.services.classroom.Classroom;
import com.google.api.services.classroom.model.*;
import com.google.api.services.drive.Drive;
import com.google.api.services.drive.model.File;
import java.io.ByteArrayOutputStream;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import org.springframework.stereotype.Service;

import java.util.*;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdTokenVerifier;
import com.google.api.client.http.javanet.NetHttpTransport;
import java.util.Collections;

import java.io.IOException; // This fixes the "missing type IOException" error
import java.security.GeneralSecurityException;

import org.springframework.beans.factory.annotation.Autowired;
import com.classroomplus.backend.repositories.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import com.google.api.services.classroom.model.UserProfile;
import com.google.api.services.classroom.model.Teacher;

@Service
public class GoogleApiService {

    @Autowired
    private UserRepository userRepository;

    @Value("${google.client.id}")
    private String CLIENT_ID;

    private static final String APPLICATION_NAME = "ClassroomPlus";
    private static final JsonFactory JSON_FACTORY = GsonFactory.getDefaultInstance();

    public Credential getCredential(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if(session != null){
            Credential cred = (Credential) session.getAttribute("googleCredential");
            if (cred == null) System.out.println("DEBUG: Session found but googleCredential is NULL");
            return cred;
        }
        System.out.println("DEBUG: No active session found for credential request");
        return null;
    }

    private Classroom getClassroom(HttpServletRequest request) throws Exception {
        Credential credential = getCredential(request);
        if (credential == null) {
            throw new Exception("User is not authenticated with Google or session expired.");
        }
        return new Classroom.Builder(
                GoogleNetHttpTransport.newTrustedTransport(),
                JSON_FACTORY,
                credential)
                .setApplicationName(APPLICATION_NAME)
                .build();
    }

    private Drive getDrive(HttpServletRequest request) throws Exception {
        Credential credential = getCredential(request);
        return new Drive.Builder(
                GoogleNetHttpTransport.newTrustedTransport(),
                JSON_FACTORY,
                credential)
                .setApplicationName(APPLICATION_NAME)
                .build();
    }

    // Fetch courses
    public List<Course> getUserCourses(HttpServletRequest request) throws Exception {

        Classroom classroom = getClassroom(request);
        ListCoursesResponse response =
                classroom.courses().list().setPageSize(100).execute();

        List<Course> courses = response.getCourses();
        if(courses == null) return new ArrayList<>();

        // --- SYNC COURSES TO USER PROFILE IN MONGODB ---
        try {
            HttpSession session = request.getSession(false);
            if (session != null && session.getAttribute("userEmail") != null) {
                String email = (String) session.getAttribute("userEmail");
                com.classroomplus.backend.models.User internalUser = userRepository.findByEmail(email).orElse(null);
                if (internalUser != null) {
                    List<String> courseIdList = new ArrayList<>();
                    for (Course c : courses) {
                        courseIdList.add(c.getId());
                    }
                    internalUser.setClassroomCourseIds(courseIdList);
                    userRepository.save(internalUser);
                    System.out.println("DEBUG: Synced " + courseIdList.size() + " courses for user " + email);
                }
            }
        } catch (Exception syncEx) {
            System.out.println("DEBUG: Failed to sync course IDs to user profile: " + syncEx.getMessage());
        }
        // ----------------------------------------------

        return courses;
    }

    // Fetch announcements + files
    public List<Map<String,Object>> getAnnouncementsWithFiles(
            HttpServletRequest request,
            String courseId) throws Exception {

        Classroom classroom = getClassroom(request);

        ListAnnouncementsResponse response =
                classroom.courses().announcements().list(courseId).execute();

        List<Announcement> announcements = response.getAnnouncements();

        List<Map<String,Object>> result = new ArrayList<>();

        if(announcements == null) return result;

        for(Announcement ann : announcements){

            Map<String,Object> item = new HashMap<>();

            item.put("text", ann.getText());
            String cTime = (ann.getCreationTime() != null) ? ann.getCreationTime() : ann.getUpdateTime();
            item.put("creationTime", cTime);

            System.out.println("Mapped announcement: " + ann.getText().substring(0, Math.min(20, ann.getText().length())) + " at " + cTime);

            List<Map<String,String>> files = new ArrayList<>();

            if(ann.getMaterials()!=null){

                for(Material m : ann.getMaterials()){

                    if(m.getDriveFile()!=null){

                        String fileId =
                                m.getDriveFile().getDriveFile().getId();

                        String title =
                                m.getDriveFile().getDriveFile().getTitle();

                        Map<String,String> file = new HashMap<>();
                        file.put("id", fileId);
                        file.put("name", title);
                        file.put("url",
                                "https://drive.google.com/file/d/"
                                        + fileId + "/view");

                        files.add(file);
                    }
                }
            }

            item.put("files", files);

            result.add(item);
        }

        return result;
    }

    // Fetch assignments + files
    public List<Map<String,Object>> getAssignmentsWithFiles(
            HttpServletRequest request,
            String courseId) throws Exception {

        Classroom classroom = getClassroom(request);

        ListCourseWorkResponse response =
                classroom.courses().courseWork().list(courseId).execute();

        List<CourseWork> works = response.getCourseWork();

        List<Map<String,Object>> result = new ArrayList<>();

        if(works == null) return result;

        for(CourseWork work : works){

            Map<String,Object> assignment = new HashMap<>();

            assignment.put("id", work.getId());
            assignment.put("courseId", work.getCourseId());
            assignment.put("title", work.getTitle());
            assignment.put("description", work.getDescription());

            // Use updateTime as fallback for creationTime
            String cTime = (work.getCreationTime() != null) ? work.getCreationTime() : work.getUpdateTime();
            if (cTime != null) {
                assignment.put("creationTime", cTime);
            }
            if (work.getDueDate() != null) {
                assignment.put("dueDate", work.getDueDate());
            }

            System.out.println("Mapped assignment: " + work.getTitle() + " at " + cTime);

            List<Map<String,String>> files = new ArrayList<>();

            if(work.getMaterials()!=null){

                for(Material m : work.getMaterials()){

                    if(m.getDriveFile()!=null){

                        String fileId =
                                m.getDriveFile().getDriveFile().getId();

                        String title =
                                m.getDriveFile().getDriveFile().getTitle();

                        Map<String,String> file = new HashMap<>();
                        file.put("id", fileId);
                        file.put("name", title);
                        file.put("url",
                                "https://drive.google.com/file/d/"
                                        + fileId + "/view");

                        files.add(file);
                    }
                }
            }

            assignment.put("files", files);

            result.add(assignment);
        }

        return result;
    }
    public List<Map<String, String>> getCourseStudents(HttpServletRequest request, String courseId) throws Exception {
        Classroom classroom = getClassroom(request);
        ListStudentsResponse response = classroom.courses().students().list(courseId).execute();
        List<Student> students = response.getStudents();
        System.out.println("DEBUG: getCourseStudents for " + courseId + " - Raw student count: " + (students != null ? students.size() : 0));
        
        List<Map<String, String>> result = new ArrayList<>();
        if (students == null) students = new ArrayList<>();
        
        for (Student s : students) {
            Map<String, String> studentInfo = new HashMap<>();
            String name = "Classmate";
            String email = "N/A";
            String photo = "";
            String userId = s.getUserId();

            if (s.getProfile() != null) {
                if (s.getProfile().getName() != null) {
                    name = s.getProfile().getName().getFullName();
                }
                email = s.getProfile().getEmailAddress();
                photo = s.getProfile().getPhotoUrl();
            }

            // Fallback: fetch profile if email is missing
            if (email == null || email.equals("N/A")) {
                try {
                    UserProfile profile = classroom.userProfiles().get(userId).execute();
                    email = profile.getEmailAddress();
                    if (profile.getName() != null) name = profile.getName().getFullName();
                    if (profile.getPhotoUrl() != null) photo = profile.getPhotoUrl();
                } catch (Exception pe) {
                    System.out.println("DEBUG: Could not fetch profile for " + userId);
                }
            }

            studentInfo.put("userId", userId);
            studentInfo.put("name", name != null ? name : "Classmate");
            studentInfo.put("email", email != null ? email : "N/A");
            studentInfo.put("photoUrl", photo != null ? photo : "");
            studentInfo.put("role", "student");
            System.out.println("DEBUG: Found student: " + studentInfo.get("name") + " (" + studentInfo.get("email") + ")");
            result.add(studentInfo);
        }

        // --- FETCH INTERNAL PEERS (NexUsers) FROM MONGODB ---
        try {
            java.util.List<com.classroomplus.backend.models.User> internalPeers = userRepository.findByClassroomCourseIdsContaining(courseId);
            System.out.println("DEBUG: NexUsers from DB for " + courseId + ": " + (internalPeers != null ? internalPeers.size() : 0));
            
            if (internalPeers != null) {
                for (com.classroomplus.backend.models.User ip : internalPeers) {
                    boolean alreadyIn = result.stream().anyMatch(p -> p.get("email").equals(ip.getEmail()));
                    if (!alreadyIn) {
                        Map<String, String> peerInfo = new HashMap<>();
                        peerInfo.put("userId", ip.getId());
                        peerInfo.put("name", (ip.getName() != null ? ip.getName() : ip.getUsername()));
                        peerInfo.put("email", ip.getEmail());
                        peerInfo.put("photoUrl", ip.getAvatar() != null ? ip.getAvatar() : "");
                        peerInfo.put("role", "student");
                        result.add(peerInfo);
                    }
                }
            }
        } catch (Exception dbEx) {
            System.out.println("DEBUG: Failed to fetch internal peers: " + dbEx.getMessage());
        }

        return result;
    }

    public String getUserEmailFromToken(String idTokenString) throws Exception {
        // This verifier uses the core library, NOT the broken oauth2 one
        GoogleIdTokenVerifier verifier = new GoogleIdTokenVerifier.Builder(new NetHttpTransport(), JSON_FACTORY)
                .setAudience(Collections.singletonList(CLIENT_ID))
                .build();

        GoogleIdToken idToken = verifier.verify(idTokenString);
        if (idToken != null) {
            return idToken.getPayload().getEmail();
        } else {
            throw new RuntimeException("Invalid ID Token");
        }
    }

    public String getDriveFileName(Credential credential, String fileId) {
        try {
            if (credential == null) return null;
            Drive drive = new Drive.Builder(
                    GoogleNetHttpTransport.newTrustedTransport(),
                    JSON_FACTORY,
                    credential)
                    .setApplicationName(APPLICATION_NAME)
                    .build();
            File fileMetadata = drive.files().get(fileId).execute();
            return fileMetadata.getName();
        } catch (Exception e) {
            System.err.println("Could not fetch file name for " + fileId + ": " + e.getMessage());
            return null;
        }
    }

    public byte[] downloadDriveFile(HttpServletRequest request, String fileId) throws Exception {
        return downloadDriveFileWithCredential(getCredential(request), fileId);
    }

    public byte[] downloadDriveFileWithCredential(Credential credential, String fileId) throws Exception {
        if (credential == null) throw new Exception("No Google Credentials provided for file download.");
        
        Drive drive = new Drive.Builder(
                GoogleNetHttpTransport.newTrustedTransport(),
                JSON_FACTORY,
                credential)
                .setApplicationName(APPLICATION_NAME)
                .build();
                
        File fileMetadata = drive.files().get(fileId).execute();
        String mimeType = fileMetadata.getMimeType();

        ByteArrayOutputStream outputStream = new ByteArrayOutputStream();
        
        // If it's a Google Workspace shortcut/doc, we must export it
        if (mimeType.contains("google-apps")) {
            String exportMimeType = "text/plain";
            if (mimeType.contains("presentation") || mimeType.contains("document")) {
                exportMimeType = "application/pdf";
            }
            drive.files().export(fileId, exportMimeType).executeMediaAndDownloadTo(outputStream);
        } else {
            drive.files().get(fileId).executeMediaAndDownloadTo(outputStream);
        }
        
        return outputStream.toByteArray();
    }

    private String extractDriveId(String url) {
        try {
            if (url.contains("/d/")) {
                String sub = url.substring(url.indexOf("/d/") + 3);
                if (sub.contains("/")) return sub.substring(0, sub.indexOf("/"));
                if (sub.contains("?")) return sub.substring(0, sub.indexOf("?"));
                return sub;
            } else if (url.contains("id=")) {
                String sub = url.substring(url.indexOf("id=") + 3);
                if (sub.contains("&")) return sub.substring(0, sub.indexOf("&"));
                return sub;
            }
        } catch (Exception e) {}
        return null;
    }
}