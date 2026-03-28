// Wait for the entire webpage (DOM) to load
document.addEventListener('DOMContentLoaded', () => {

    // --- 1. Get references to all our HTML elements ---
    const loginSection = document.getElementById('login-section');
    const dashboardSection = document.getElementById('dashboard-section');
    const loginButton = document.getElementById('login-button');
    const logoutButton = document.getElementById('logout-button');

    // NEW references for the dashboard
    const loadingSpinner = document.getElementById('loading-spinner');
    const courseList = document.getElementById('course-list');
    const errorMessage = document.getElementById('error-message');


    // --- 2. Main Function: Check login status on page load ---
    async function checkLoginStatus() {
        try {
            // Call our Spring Boot backend's /api/auth/status endpoint
            const response = await fetch('/api/auth/status');
            
            if (!response.ok) {
                throw new Error('Could not connect to server.');
            }

            const data = await response.json();

            // data will be: {"isAuthenticated": true} or {"isAuthenticated": false}
            
            if (data.isAuthenticated) {
                // User is logged in: Show dashboard, hide login
                showDashboard();
            } else {
                // User is not logged in: Show login, hide dashboard
                showLogin();
            }
        } catch (error) {
            console.error('Error checking login status:', error);
            // If the server is down, just show the login page
            showLogin();
        }
    }

    // --- 3. Click Handlers ---

    // When "Login" button is clicked
    loginButton.addEventListener('click', async () => {
        try {
            // Ask our backend for the Google login URL
            const response = await fetch('/api/auth/login');
            const data = await response.json();

            if (data.url) {
                // We got the URL. Redirect the user to Google.
                window.location.href = data.url;
            } else {
                throw new Error('No login URL received from server.');
            }
        } catch (error) {
            console.error('Error during login:', error);
            alert('Error starting login. Please try again.');
        }
    });

    // When "Logout" button is clicked
    logoutButton.addEventListener('click', async () => {
        try {
            // Tell our backend to log the user out (clears the session)
            await fetch('/api/auth/logout');
            
            // After successful logout, show the login page
            showLogin();
            
        } catch (error) {
            console.error('Error during logout:', error);
        }
    });

    // --- 4. NEW: Function to fetch and display courses ---
    async function fetchCourses() {
        // Clear any old data
        courseList.innerHTML = '';
        errorMessage.classList.add('hidden');
        
        // Show loading spinner
        loadingSpinner.classList.remove('hidden');
        courseList.classList.add('hidden');

        try {
            // Call our new backend endpoint
            const response = await fetch('/api/dashboard/courses');

            if (!response.ok) {
                // Handle errors (like 401 or 500)
                const errorData = await response.text();
                throw new Error(errorData || 'Failed to fetch courses');
            }

            // The data is a list of Course objects
            const courses = await response.json();
            
            // Hide the spinner
            loadingSpinner.classList.add('hidden');

            if (courses.length > 0) {
                // Show the list
                courseList.classList.remove('hidden');
                
                // Loop through each course and create an HTML list item
                courses.forEach(course => {
                    const li = document.createElement('li');
                    li.className = 'p-4 bg-gray-50 border border-gray-200 rounded-lg';
                    
                    // Use the 'name' property from the Google Course object
                    li.textContent = course.name; 
                    
                    courseList.appendChild(li);
                });
            } else {
                // No courses found
                errorMessage.textContent = 'No courses found.';
                errorMessage.classList.remove('hidden');
            }

        } catch (error) {
            console.error('Error fetching courses:', error);
            loadingSpinner.classList.add('hidden');
            errorMessage.textContent = `Error: ${error.message}`;
            errorMessage.classList.remove('hidden');
        }
    }


    // --- 5. Helper Functions (UI) ---
    function showDashboard() {
        loginSection.classList.add('hidden');
        dashboardSection.classList.remove('hidden');
        logoutButton.classList.remove('hidden');

        // *** NEW: When the dashboard is shown, fetch the courses ***
        fetchCourses(); 
    }

    function showLogin() {
        loginSection.classList.remove('hidden');
        dashboardSection.classList.add('hidden');
        logoutButton.classList.add('hidden');
    }

    // --- 6. Start the application ---
    checkLoginStatus();
});

