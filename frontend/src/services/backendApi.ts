// All URLs are relative — Vite proxies /api/* to localhost:8080
const FETCH_OPTS: RequestInit = { credentials: "include" };

export const fetchCourses = async () => {
  try {
    const res = await fetch(`/api/dashboard/courses`, FETCH_OPTS);
    if (!res.ok) throw new Error("Failed to fetch courses");
    return await res.json();
  } catch (error) {
    console.error("Error fetching courses:", error);
    return [];
  }
};

export const fetchAnnouncements = async (courseId: string) => {
  try {
    const res = await fetch(`/api/dashboard/announcements/${courseId}`, FETCH_OPTS);
    if (!res.ok) throw new Error("Failed to fetch announcements");
    return await res.json();
  } catch (error) {
    console.error(`Error fetching announcements for ${courseId}:`, error);
    return [];
  }
};

export const fetchAssignments = async (courseId: string) => {
  try {
    const res = await fetch(`/api/dashboard/assignments/${courseId}`, FETCH_OPTS);
    if (!res.ok) throw new Error("Failed to fetch assignments");
    return await res.json();
  } catch (error) {
    console.error(`Error fetching assignments for ${courseId}:`, error);
    return [];
  }
};

export const fetchPeers = async (courseId: string) => {
  try {
    const res = await fetch(`/api/communication/peers?courseId=${courseId}`, FETCH_OPTS);
    if (!res.ok) throw new Error("Failed to fetch peers");
    return await res.json();
  } catch (error) {
    console.error("Error fetching peers:", error);
    return [];
  }
};

export const fetchMessages = async (courseId: string, peerEmail: string) => {
  try {
    const res = await fetch(`/api/communication/messages?courseId=${courseId}&peerEmail=${peerEmail}`, FETCH_OPTS);
    return await res.json();
  } catch (error) {
    console.error("Error fetching messages:", error);
    return [];
  }
};

export const sendMessage = async (courseId: string, peerEmail: string, content: string) => {
  try {
    const res = await fetch(`/api/communication/messages`, {
      ...FETCH_OPTS,
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ courseId, peerEmail, content })
    });
    return await res.json();
  } catch (error) {
    console.error("Error sending message:", error);
  }
};

export const fetchForums = async (courseId: string) => {
  try {
    const res = await fetch(`/api/communication/forums?courseId=${courseId}`, FETCH_OPTS);
    return await res.json();
  } catch (error) {
    console.error("Error fetching forums:", error);
    return [];
  }
};

export const createForumTopic = async (topicData: { courseId: string, title: string, content: string, authorName: string }) => {
  try {
    const res = await fetch(`/api/communication/forums`, {
      ...FETCH_OPTS,
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(topicData)
    });
    return await res.json();
  } catch (error) {
    console.error("Error creating topic:", error);
  }
};

export const postForumReply = async (topicId: string, replyData: { content: string, authorName: string }) => {
  try {
    const res = await fetch(`/api/communication/forums/${topicId}/reply`, {
      ...FETCH_OPTS,
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(replyData)
    });
    return await res.json();
  } catch (error) {
    console.error("Error posting reply:", error);
  }
};

export const fetchRecentMessages = async () => {
  try {
    const res = await fetch(`/api/communication/recent-messages`, FETCH_OPTS);
    if (!res.ok) throw new Error("Failed to fetch recent messages");
    return await res.json();
  } catch (error) {
    console.error("Error fetching recent messages:", error);
    return [];
  }
};

export const fetchMyTopics = async () => {
  try {
    const res = await fetch(`/api/communication/my-topics`, FETCH_OPTS);
    if (!res.ok) throw new Error("Failed to fetch my topics");
    return await res.json();
  } catch (error) {
    console.error("Error fetching my topics:", error);
    return [];
  }
};

export const setUsernameOnBackend = async (username: string) => {
  try {
    const res = await fetch(`/api/auth/set-username`, {
      ...FETCH_OPTS,
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username })
    });
    return await res.json();
  } catch (error) {
    console.error("Error setting username:", error);
    return { success: false, error: "Network error" };
  }
};

export const generateQuizFromFile = async (file: File) => {
  try {
    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch(`/api/ai/generate-quiz`, {
      method: "POST",
      credentials: "include",
      body: formData,
    });
    
    if (!res.ok) {
      const errText = await res.text();
      console.error("Quiz generation failed:", res.status, errText);
      throw new Error("Failed to generate quiz: " + res.status);
    }
    
    const text = await res.text();
    try {
      return JSON.parse(text);
    } catch {
      console.error("Failed to parse quiz response:", text);
      return null;
    }
  } catch (error) {
    console.error("Error generating quiz from file:", error);
    return null;
  }
};

export const generateQuizFromDrive = async (fileId: string, fileName: string) => {
  try {
    const res = await fetch(`/api/ai/generate-quiz-from-drive?fileId=${fileId}&fileName=${encodeURIComponent(fileName)}`, {
      method: "POST",
      credentials: "include"
    });
    if (!res.ok) {
      const errText = await res.text();
      console.error("Drive quiz generation failed:", res.status, errText);
      throw new Error("Failed to generate quiz from drive: " + res.status);
    }
    const text = await res.text();
    try {
      return JSON.parse(text);
    } catch {
      console.error("Failed to parse drive quiz response:", text);
      return null;
    }
  } catch (error) {
    console.error("Error generating quiz from drive:", error);
    return null;
  }
};

export const simplifyText = async (text: string) => {
  try {
    const res = await fetch(`/api/ai/simplify`, {
      ...FETCH_OPTS,
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: text
    });
    if (!res.ok) throw new Error("Failed to simplify text");
    return await res.text();
  } catch (error) {
    console.error("Error simplifying text:", error);
    return null;
  }
};

export const generateAdvancedQuiz = async (params: { 
  files?: File[], 
  fileIds?: string[], 
  difficulty: string, 
  count: number 
}) => {
  try {
    const formData = new FormData();
    if (params.files) {
      params.files.forEach(f => formData.append("files", f));
    }
    if (params.fileIds) {
      params.fileIds.forEach(id => formData.append("fileIds", id));
    }
    formData.append("difficulty", params.difficulty);
    formData.append("count", params.count.toString());

    const res = await fetch(`/api/ai/generate-quiz-advanced`, {
      method: "POST",
      credentials: "include",
      body: formData,
    });
    
    if (!res.ok) {
      const errText = await res.text();
      console.error("Advanced quiz generation failed:", res.status, errText);
      throw new Error("Failed to generate advanced quiz: " + res.status);
    }
    
    const text = await res.text();
    try {
      return JSON.parse(text);
    } catch {
      console.error("Failed to parse advanced quiz response:", text);
      return null;
    }
  } catch (error) {
    console.error("Error generating advanced quiz:", error);
    return null;
  }
};

