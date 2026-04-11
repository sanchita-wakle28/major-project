package com.classroomplus.backend;

import java.io.IOException;
import java.security.GeneralSecurityException;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.view.RedirectView;

import com.google.api.client.auth.oauth2.Credential;
import com.google.api.client.auth.oauth2.TokenResponse;
import com.google.api.client.googleapis.auth.oauth2.GoogleAuthorizationCodeFlow;
// This import is needed for the fix on line 118
import com.google.api.client.googleapis.auth.oauth2.GoogleAuthorizationCodeRequestUrl;
import com.google.api.client.googleapis.auth.oauth2.GoogleClientSecrets;
import com.google.api.client.googleapis.javanet.GoogleNetHttpTransport;
import com.google.api.client.http.javanet.NetHttpTransport;
import com.google.api.client.json.JsonFactory;
import com.google.api.client.json.gson.GsonFactory;
import com.google.api.services.classroom.ClassroomScopes;
import com.google.api.services.drive.DriveScopes;
import com.google.api.services.forms.v1.FormsScopes;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;

import com.classroomplus.backend.models.User;
import com.classroomplus.backend.repositories.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import java.util.Optional;
import com.classroomplus.backend.GoogleApiService;


/**
 * AuthController
 * This class handles all authentication requests for the application.
 * It follows the Google OAuth 2.0 flow and uses HttpSessions to manage
 * user credentials.
 */



@RestController
@RequestMapping("/api/auth")
public class AuthController {
	
	@Autowired
	private UserRepository userRepository;
	// 2. Inject the Google API Service (This fixes your current error)
    @Autowired
    private GoogleApiService googleApiService;
    // Temporary token store to bridge cross-origin session gap
    private static final Map<String, Credential> pendingCredentials = new ConcurrentHashMap<>();

    // --- Constants ---
    private static final JsonFactory JSON_FACTORY = GsonFactory.getDefaultInstance();
    
    // Define all the permissions (scopes) your app will need.
    private static final List<String> SCOPES = Arrays.asList(
    		"openid",        // <--- ADD THIS
            "email",         // <--- ADD THIS
            "profile",
    		// Classroom (Read)
            ClassroomScopes.CLASSROOM_COURSES_READONLY,
            ClassroomScopes.CLASSROOM_COURSEWORK_ME_READONLY,
            ClassroomScopes.CLASSROOM_ANNOUNCEMENTS_READONLY,
            ClassroomScopes.CLASSROOM_STUDENT_SUBMISSIONS_ME_READONLY,
            ClassroomScopes.CLASSROOM_ROSTERS_READONLY,
            "https://www.googleapis.com/auth/classroom.profile.emails",

            // Classroom (Write - for submitting assignments)
            ClassroomScopes.CLASSROOM_COURSEWORK_STUDENTS,

            // Drive (Read - for reading teacher's materials)
            DriveScopes.DRIVE_READONLY,

            // Drive (Write - for uploading student's work to their Drive)
            DriveScopes.DRIVE_FILE,

            // Forms (Write - for creating AI-generated quizzes)
            FormsScopes.FORMS_BODY
    );

    // --- Class Members ---
    private static NetHttpTransport HTTP_TRANSPORT;
    private GoogleAuthorizationCodeFlow flow;

    // --- Configuration Properties (from application.properties) ---
    @Value("${google.client.id}")
    private String CLIENT_ID;

    @Value("${google.client.secret}")
    private String CLIENT_SECRET;

    @Value("${google.redirect.uri}")
    private String REDIRECT_URI;

    @Value("${app.frontend.url}")
    private String frontEndUrl;

    /**
     * Helper method to build or get the GoogleAuthorizationCodeFlow object.
     * This is safer than using a constructor, as it ensures the @Value
     * properties (CLIENT_ID, etc.) have been injected by Spring first.
     */
    private GoogleAuthorizationCodeFlow getFlow() throws GeneralSecurityException, IOException {
        if (flow == null) {
            if (HTTP_TRANSPORT == null) {
                HTTP_TRANSPORT = GoogleNetHttpTransport.newTrustedTransport();
            }

            // Build ClientSecrets object in memory from properties
            GoogleClientSecrets.Details web = new GoogleClientSecrets.Details();
            web.setClientId(CLIENT_ID);
            web.setClientSecret(CLIENT_SECRET);
            GoogleClientSecrets clientSecrets = new GoogleClientSecrets().setWeb(web);

            // Build the flow
            flow = new GoogleAuthorizationCodeFlow.Builder(
                    HTTP_TRANSPORT, JSON_FACTORY, clientSecrets, SCOPES)
                    .build();
        }
        return flow;
    }

    /**
     * [ENDPOINT 1: /api/auth/login]
     * Called by the frontend to start the login process.
     * @return A JSON object containing the Google URL to redirect the user to.
     */
    @GetMapping("/login")
    public Map<String, String> getLoginUrl() {
        Map<String, String> response = new HashMap<>();
        try {
            // Get the flow and create an authorization URL
            // ✅ FIX: Use the Google-specific class here
            GoogleAuthorizationCodeRequestUrl url = getFlow().newAuthorizationUrl();
            
            // Set the redirect URI (where Google sends the user back)
            url.setRedirectUri(REDIRECT_URI);
            
            // Ask for a "refresh token". This is CRITICAL.
            // It allows your app to get new access tokens without asking the user
            // to log in again every 60 minutes.
            url.setAccessType("offline");
            url.set("prompt", "consent select_account"); // Correct way to set prompt

            response.put("url", url.build());
            return response;

        } catch (Exception e) {
            e.printStackTrace();
            response.put("error", "Error creating login URL");
            return response;
        }
    }

    /**
     * [ENDPOINT 2: /api/auth/callback]
     * This is the endpoint that Google redirects to after the user logs in.
     * It "catches" the authorization code, exchanges it for a credential,
     * and saves that credential in the user's session.
     * * @param code The authorization code from Google.
     * @param request The HTTP request, used to get the session.
     * @return A RedirectView that sends the user's browser back to the frontend homepage.
     */
    @GetMapping("/callback")
    public RedirectView handleCallback(@RequestParam("code") String code, HttpServletRequest request) {
        try {
            TokenResponse tokenResponse = getFlow().newTokenRequest(code)
                    .setRedirectUri(REDIRECT_URI)
                    .execute();

            Credential credential = getFlow().createAndStoreCredential(tokenResponse, null);

            // Extract the ID Token safely
            Object idTokenObj = tokenResponse.get("id_token");
            if (idTokenObj == null) {
                throw new RuntimeException("ID Token is missing. Ensure 'openid' scope is added.");
            }
            
            String email = googleApiService.getUserEmailFromToken(idTokenObj.toString());
            // Check if user exists in MongoDB
            Optional<User> existingUser = userRepository.findByEmail(email);
            String token = UUID.randomUUID().toString();
            pendingCredentials.put(token, credential);

            // Always ensure the user exists in our database
            if (existingUser.isEmpty()) {
                User newUser = new User();
                newUser.setEmail(email);
                userRepository.save(newUser);
            }

            // Redirect to the frontend auth page for token exchange.
            // Using relative path to ensure it works on both localhost and Render
            return new RedirectView(frontEndUrl + "/auth?google_auth=success&token=" + token + "&email=" + email);

        } catch (Exception e) {
            System.err.println("CRITICAL: OAuth Callback Failed!");
            e.printStackTrace();
            String errorMessage = e.getMessage() != null ? e.getMessage() : "Unknown Error";
            try {
                // Encode the error message to safely pass it in the URL
                String encodedMsg = URLEncoder.encode(errorMessage, StandardCharsets.UTF_8.toString());
                return new RedirectView(frontEndUrl + "/auth?error=auth_failed&message=" + encodedMsg);
            } catch (Exception encodeEx) {
                return new RedirectView(frontEndUrl + "/auth?error=auth_failed");
            }
        }
    }

    /**
     * [ENDPOINT 3: /api/auth/exchange]
     * Exchanges a one-time token for a session credential.
     * The React frontend calls this after returning from Google OAuth.
     */
 // Update /status to return the User object from MongoDB
    @GetMapping("/status")
    public Map<String, Object> getAuthStatus(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        Map<String, Object> response = new HashMap<>();
        
        if (session != null && session.getAttribute("googleCredential") != null) {
            // Retrieve the email we stored during callback/exchange
            String email = (String) session.getAttribute("userEmail");
            Optional<User> user = userRepository.findByEmail(email);
            
            response.put("isAuthenticated", true);
            response.put("user", user.orElse(null)); // Send the full MongoDB User object
        } else {
            response.put("isAuthenticated", false);
        }
        return response;
    }

    // Update /exchange to link the session to an email
    @GetMapping("/exchange")
    public Map<String, Object> exchangeToken(@RequestParam String token, @RequestParam String email, HttpServletRequest request) {
        Credential credential = pendingCredentials.remove(token);
        Map<String, Object> response = new HashMap<>();
        
        if (credential != null) {
            HttpSession session = request.getSession(true); // Create the session
            session.setAttribute("googleCredential", credential);
            session.setAttribute("userEmail", email); // Store email for the /status check
            
            response.put("success", true);
        } else {
            response.put("success", false);
        }
        return response;
    }

    @PostMapping("/set-username")
    public Map<String, Object> setUsername(@RequestBody Map<String, String> body, HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        Map<String, Object> response = new HashMap<>();
        
        if (session != null && session.getAttribute("userEmail") != null) {
            String email = (String) session.getAttribute("userEmail");
            String username = body.get("username");
            
            if (userRepository.existsByUsername(username)) {
                response.put("success", false);
                response.put("error", "Username already taken");
                return response;
            }

            Optional<User> userOpt = userRepository.findByEmail(email);
            if (userOpt.isPresent()) {
                User user = userOpt.get();
                
                // If the name is exactly the same, do nothing but return success
                if (username.equals(user.getUsername())) {
                    response.put("success", true);
                    response.put("user", user);
                    return response;
                }

                user.setUsername(username);
                user.setName(username);
                user.setUsernameChangeCount(user.getUsernameChangeCount() + 1);
                userRepository.save(user);

                response.put("success", true);
                response.put("user", user);
            } else {
                response.put("success", false);
                response.put("error", "User not found");
            }
        } else {
            response.put("success", false);
            response.put("error", "Not authenticated");
        }
        return response;
    }

    /**
     * [ENDPOINT 4: /api/auth/logout]
     * Called by the frontend when the user clicks "Logout".
     * Invalidates the user's session, effectively logging them out.
     * * @param request The HTTP request, used to get the session.
     * @return A JSON object with a success message.
     */
    @GetMapping("/logout")
    public Map<String, String> logout(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session != null) {
            session.invalidate(); // Clear the session
        }
        Map<String, String> response = new HashMap<>();
        response.put("message", "Logged out successfully");
        return response;
    }
}

