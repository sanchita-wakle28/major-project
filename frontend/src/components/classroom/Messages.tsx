import React, { useState, useEffect, useCallback } from "react";
import { useAppContext } from "../../context/AppContext";
import { MessageSquare, Users, Search, Send, User, MessageCircle, Info, ArrowLeft, ChevronRight, RefreshCw, Shield, HelpCircle } from "lucide-react";
import { 
  fetchCourses, fetchPeers, fetchMessages, sendMessage, 
  fetchForums, createForumTopic, postForumReply, 
  fetchAnnouncements, fetchAssignments 
} from "../../services/backendApi";

const Messages = () => {
  const { theme, currentUser: user } = useAppContext();
  const [activeTab, setActiveTab] = useState<"updates" | "forum" | "peers" | "chat" | "topic_detail">("peers");
  const [selectedPeer, setSelectedPeer] = useState<any>(null);
  const [selectedTopic, setSelectedTopic] = useState<any>(null);
  
  const [courses, setCourses] = useState<any[]>([]);
  const [peers, setPeers] = useState<any[]>([]);
  const [updates, setUpdates] = useState<any[]>([]);
  const [forums, setForums] = useState<any[]>([]);
  
  const [chatHistory, setChatHistory] = useState<any[]>([]);
  const [newMsg, setNewMsg] = useState("");
  const [newReply, setNewReply] = useState("");
  const [loading, setLoading] = useState(false);

  // Helper for "2 hr ago" / "2 days ago"
  const formatRelativeTime = (dateInput?: any) => {
    if (!dateInput) return "No date";
    try {
      // Google API sometimes returns a DateTime object with a 'value' field
      let dateString = typeof dateInput === "object" ? dateInput.value || dateInput.date : dateInput;
      if (!dateString) return "No date";

      const now = new Date();
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return "No date";

      const diff = now.getTime() - date.getTime();
      const seconds = Math.floor(diff / 1000);
      const minutes = Math.floor(seconds / 60);
      const hours = Math.floor(minutes / 60);
      const days = Math.floor(hours / 24);

      if (days > 0) return `${days} day${days > 1 ? 's' : ''} ago`;
      if (hours > 0) return `${hours} hr${hours > 1 ? 's' : ''} ago`;
      if (minutes > 0) return `${minutes} min${minutes > 1 ? 's' : ''} ago`;
      return "Just now";
    } catch {
      return "No date";
    }
  };

  const textColor = "var(--foreground)";
  const subColor = "var(--muted-foreground)";
  const cardBg = "color-mix(in srgb, var(--card), transparent 30%)";
  const border = "color-mix(in srgb, var(--border), transparent 50%)";

  // 1. Initial Load: Courses
  useEffect(() => {
    fetchCourses().then(setCourses).catch(console.error);
  }, []);

  // 2. Load Peers & Updates & Forums across all courses
  const loadAllData = useCallback(async () => {
    if (courses.length === 0) return;
    setLoading(true);
    try {
      const allPeers: any[] = [];
      const allUpdates: any[] = [];
      const allForums: any[] = [];

      await Promise.all(courses.map(async (c) => {
        const [p, ann, ass, f] = await Promise.all([
          fetchPeers(c.id).catch(() => []),
          fetchAnnouncements(c.id).catch(() => []),
          fetchAssignments(c.id).catch(() => []),
          fetchForums(c.id).catch(() => [])
        ]);
        
        // Add course context to each item
        if (Array.isArray(p)) allPeers.push(...p.map((x: any) => ({ ...x, course: c.name, courseId: c.id })));
        if (Array.isArray(ann)) allUpdates.push(...ann.map((x: any) => ({ ...x, course: c.name, type: 'announcement' })));
        if (Array.isArray(ass)) allUpdates.push(...ass.map((x: any) => ({ ...x, course: c.name, type: 'assignment', text: x.title })));
        if (Array.isArray(f)) allForums.push(...f);
      }));

      // Filter out self from peers if email is available
      const filteredPeers = user?.email 
        ? allPeers.filter(p => p.email !== user.email)
        : allPeers;

      // Deduplicate peers by userId (more reliable if email is missing)
      const uniquePeers = Array.from(new Map(filteredPeers.map(p => [p.userId || p.email, p])).values());

      setPeers(uniquePeers);
      setUpdates(allUpdates.sort((a, b) => new Date(b.creationTime).getTime() - new Date(a.creationTime).getTime()));
      setForums(allForums);
    } catch (err) {
      console.error("Error loading communication data:", err);
    } finally {
      setLoading(false);
    }
  }, [courses, user]);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  // 3. Messaging Logic
  const handleOpenChat = async (peer: any) => {
    setSelectedPeer(peer);
    setActiveTab("chat");
    const history = await fetchMessages(peer.courseId, peer.email);
    setChatHistory(history || []);
  };

  const handleSendMessage = async () => {
    if (!newMsg.trim() || !selectedPeer) return;
    const sent = await sendMessage(selectedPeer.courseId, selectedPeer.email, newMsg.trim());
    if (sent) {
      setChatHistory([...chatHistory, sent]);
      setNewMsg("");
    }
  };

  const handleOpenTopic = (topic: any) => {
    setSelectedTopic(topic);
    setActiveTab("topic_detail");
  };

  const handlePostReply = async () => {
    if (!newReply.trim() || !selectedTopic) return;
    const updatedTopic = await postForumReply(selectedTopic.id, { 
      content: newReply.trim(), 
      authorName: "Anonymous Student" 
    });
    if (updatedTopic) {
      setSelectedTopic(updatedTopic);
      setNewReply("");
      // Update global forums list too
      setForums(forums.map(f => f.id === updatedTopic.id ? updatedTopic : f));
    }
  };

  const [showNewTopicModal, setShowNewTopicModal] = useState(false);
  const [topicTitle, setTopicTitle] = useState("");
  const [topicContent, setTopicContent] = useState("");
  const [selectedTopicCourse, setSelectedTopicCourse] = useState("");

  const handleCreateTopic = async () => {
    if (!topicTitle.trim() || !topicContent.trim() || !selectedTopicCourse) return;
    const author = user?.username || user?.name || "Student";
    console.log("Creating topic payload:", {
      courseId: selectedTopicCourse,
      title: topicTitle.trim(),
      content: topicContent.trim(),
      authorName: author
    });

    const created = await createForumTopic({
      courseId: selectedTopicCourse,
      title: topicTitle.trim(),
      content: topicContent.trim(),
      authorName: "Anonymous Student"
    });
    
    console.log("Topic creation result:", created);
    if (created) {
      setForums([created, ...forums]);
      setShowNewTopicModal(false);
      setTopicTitle("");
      setTopicContent("");
    }
  };

  return (
    <div style={{ padding: "20px", display: "flex", flexDirection: "column", height: "calc(100vh - 120px)", position: "relative" }}>
      
      {showNewTopicModal && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "color-mix(in srgb, var(--background), transparent 50%)", backdropFilter: "blur(12px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 200 }}>
          <div style={{ background: "color-mix(in srgb, var(--card), transparent 10%)", padding: "32px", borderRadius: "32px", border: "1px solid color-mix(in srgb, var(--border), transparent 50%)", width: "100%", maxWidth: "500px", display: "flex", flexDirection: "column", gap: "16px", boxShadow: "0 40px 100px rgba(0,0,0,0.3)" }}>
            <h3 style={{ margin: 0, color: textColor, fontWeight: "800", fontSize: "24px" }}>Create New Topic</h3>
            <select value={selectedTopicCourse} onChange={e => setSelectedTopicCourse(e.target.value)} style={{ padding: "14px", borderRadius: "14px", border: `1px solid ${border}`, background: "color-mix(in srgb, var(--background), transparent 50%)", color: textColor, fontWeight: "600" }}>
              <option value="">Select Course...</option>
              {courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <input type="text" placeholder="Title" value={topicTitle} onChange={e => setTopicTitle(e.target.value)} style={{ padding: "14px", borderRadius: "14px", border: `1px solid ${border}`, background: "color-mix(in srgb, var(--background), transparent 50%)", color: textColor, fontWeight: "600" }} />
            <textarea placeholder="Tell us more..." value={topicContent} onChange={e => setTopicContent(e.target.value)} style={{ padding: "14px", borderRadius: "14px", border: `1px solid ${border}`, background: "color-mix(in srgb, var(--background), transparent 50%)", color: textColor, fontWeight: "600", height: "120px", resize: "none" }} />
            <div style={{ display: "flex", gap: "12px", justifyContent: "flex-end", marginTop: "12px" }}>
              <button onClick={() => setShowNewTopicModal(false)} style={{ padding: "14px 28px", borderRadius: "14px", border: "none", background: "transparent", color: subColor, cursor: "pointer", fontWeight: "700" }}>Cancel</button>
              <button onClick={handleCreateTopic} style={{ padding: "14px 28px", borderRadius: "14px", border: "none", background: "linear-gradient(135deg, var(--primary), var(--secondary))", color: "var(--primary-foreground)", fontWeight: "800", cursor: "pointer", boxShadow: "0 8px 24px rgba(0,0,0,0.2)" }}>Post Topic</button>
            </div>
          </div>
        </div>
      )}

      {/* Header & Tabs (Visible in main views) */}
      {["updates", "forum", "peers"].includes(activeTab) && (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
          <div>
            <h2 style={{ margin: "0", fontSize: "28px", fontWeight: "700", color: textColor }}>
              {activeTab === "updates" ? "Classroom Updates" : activeTab === "forum" ? "Study Hub" : "Peer Messaging"}
            </h2>
            <p style={{ margin: "4px 0 0 0", color: subColor, fontSize: "14px" }}>
              {activeTab === "updates" ? "Real-time stream of all course activity" : activeTab === "forum" ? "Discuss topics with your classmates" : "Connect directly with peers from your courses"}
            </p>
            {activeTab === "forum" && (
              <div 
                title="Privacy Protection: Your identity is completely hidden. All forum posts and replies are shown as 'Anonymous' for your safety."
                style={{ 
                  marginTop: "12px", 
                  width: "24px",
                  height: "24px",
                  borderRadius: "50%",
                  background: "color-mix(in srgb, var(--primary), transparent 94%)", 
                  color: "var(--primary)", 
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "help",
                  border: "1px dashed color-mix(in srgb, var(--primary), transparent 80%)",
                  transition: "all 0.2s"
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.background = "var(--primary)";
                  e.currentTarget.style.color = "white";
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.background = "color-mix(in srgb, var(--primary), transparent 94%)";
                  e.currentTarget.style.color = "var(--primary)";
                }}
              >
                <Shield size={14} />
              </div>
            )}
          </div>
          
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            {activeTab === "forum" && (
              <button onClick={() => setShowNewTopicModal(true)} style={{ padding: "10px 20px", borderRadius: "12px", border: "none", background: "linear-gradient(135deg, var(--primary), var(--secondary))", color: "var(--primary-foreground)", fontWeight: "700", cursor: "pointer", fontSize: "14px" }}>
                + New Topic
              </button>
            )}
            <button 
              onClick={loadAllData} 
              disabled={loading}
              style={{ background: "none", border: "none", color: subColor, cursor: "pointer", display: "flex", alignItems: "center", padding: "8px" }}
              title="Refresh Data"
            >
              <RefreshCw size={20} className={loading ? "animate-spin" : ""} />
            </button>
            <div style={{ display: "flex", background: "color-mix(in srgb, var(--muted), transparent 90%)", padding: "4px", borderRadius: "14px", border: `1px solid ${border}` }}>
              {[
                { id: "peers", icon: <User size={16} />, label: "Peers" },
                { id: "forum", icon: <Users size={16} />, label: "Forum" },
                { id: "updates", icon: <Info size={16} />, label: "Updates" }
              ].map(tab => (
                <button 
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  style={{ 
                    padding: "10px 18px", borderRadius: "11px", border: "none", fontSize: "14px", fontWeight: "600",
                    background: activeTab === tab.id ? "linear-gradient(135deg, var(--primary), var(--secondary))" : "transparent",
                    color: activeTab === tab.id ? "var(--primary-foreground)" : subColor,
                    cursor: "pointer", transition: "all 0.2s", display: "flex", alignItems: "center", gap: "8px"
                  }}
                >
                  {tab.icon} {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div style={{ flex: 1, overflowY: "auto", paddingRight: "10px" }}>
        {activeTab === "peers" && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "20px" }}>
            {peers.length > 0 ? peers.map((peer, idx) => (
              <div key={idx} onClick={() => handleOpenChat(peer)} style={{ 
                background: cardBg, padding: "20px", borderRadius: "24px", border: `1px solid ${border}`,
                display: "flex", gap: "16px", alignItems: "center", cursor: "pointer", transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)"
              }}
              onMouseEnter={(e) => { e.currentTarget.style.transform = "translateY(-5px)"; e.currentTarget.style.borderColor = "var(--primary)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.borderColor = border; }}
              >
                <div style={{ width: "56px", height: "56px", borderRadius: "16px", overflow: "hidden", background: "color-mix(in srgb, var(--muted), transparent 80%)" }}>
                  {peer.photoUrl ? (
                    <img src={peer.photoUrl} alt={peer.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  ) : (
                    <div style={{ width: "100%", height: "100%", background: "linear-gradient(135deg, var(--primary), var(--secondary))", color: "var(--primary-foreground)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "800", fontSize: "20px" }}>{peer.name.charAt(0)}</div>
                  )}
                </div>
                <div style={{ minWidth: 0 }}>
                  <h4 style={{ margin: 0, fontSize: "16px", fontWeight: "700", color: textColor, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{peer.name}</h4>
                  <p style={{ margin: 0, fontSize: "12px", color: "var(--primary)", fontWeight: "600" }}>{peer.course}</p>
                </div>
              </div>
            )) : !loading && <p style={{ color: subColor, textAlign: "center", marginTop: "40px" }}>No classmates found across your courses.</p>}
          </div>
        )}

        {activeTab === "updates" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {updates.map((upd, idx) => (
              <div key={idx} style={{ background: cardBg, padding: "20px", borderRadius: "16px", border: `1px solid ${border}`, display: "flex", gap: "16px" }}>
                <div style={{ width: "40px", height: "40px", borderRadius: "50%", background: "color-mix(in srgb, var(--primary), transparent 90%)", color: "var(--primary)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  {upd.type === 'assignment' ? <MessageSquare size={20} /> : <Info size={20} />}
                </div>
                <div>
                  <div style={{ display: "flex", gap: "8px", alignItems: "center", marginBottom: "4px" }}>
                    <span style={{ fontWeight: "700", color: textColor, fontSize: "14px" }}>{upd.course}</span>
                    <span style={{ fontSize: "12px", color: subColor }}>
                      {formatRelativeTime(upd.creationTime)}
                    </span>
                  </div>
                  <p style={{ margin: 0, fontSize: "14px", color: textColor, opacity: 0.9 }}>{upd.text}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === "forum" && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: "20px" }}>
            {forums.map((topic, idx) => (
              <div key={idx} onClick={() => handleOpenTopic(topic)} style={{ 
                background: cardBg, padding: "24px", borderRadius: "24px", border: `1px solid ${border}`,
                display: "flex", flexDirection: "column", gap: "16px", cursor: "pointer", transition: "all 0.2s"
              }}>
                <h4 style={{ margin: 0, fontSize: "19px", fontWeight: "700", color: textColor }}>{topic.title}</h4>
                <p style={{ margin: 0, fontSize: "14px", color: subColor, WebkitLineClamp: 2, WebkitBoxOrient: "vertical", display: "-webkit-box", overflow: "hidden" }}>{topic.content}</p>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "8px" }}>
                  <span style={{ fontSize: "12px", color: subColor }}>By Anonymous • {formatRelativeTime(topic.createdAt)}</span>
                  <div style={{ display: "flex", alignItems: "center", gap: "4px", color: "var(--primary)", fontSize: "13px" }}>
                    <MessageCircle size={14} /> {topic.replies?.length || 0} Replies
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Popups (Chat / Detail) */}
      {activeTab === "chat" && selectedPeer && (
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, display: "flex", flexDirection: "column", background: "var(--background)", borderRadius: "24px", zIndex: 100 }}>
          <div style={{ padding: "20px", borderBottom: `1px solid ${border}`, display: "flex", alignItems: "center", gap: "16px", background: "color-mix(in srgb, var(--card), transparent 50%)", backdropFilter: "blur(12px)", borderTopLeftRadius: "24px", borderTopRightRadius: "24px" }}>
            <button onClick={() => setActiveTab("peers")} style={{ background: "none", border: "none", color: textColor, cursor: "pointer", display: "flex", alignItems: "center" }}><ArrowLeft size={20} /></button>
            <div style={{ fontWeight: "800", color: textColor, fontSize: "18px" }}>{selectedPeer.name}</div>
          </div>
          <div style={{ flex: 1, overflowY: "auto", padding: "20px", display: "flex", flexDirection: "column", gap: "12px" }}>
            {chatHistory.map((m, i) => (
              <div key={i} style={{ alignSelf: m.senderEmail === user?.email ? 'flex-end' : 'flex-start', background: m.senderEmail === user?.email ? 'var(--primary)' : 'color-mix(in srgb, var(--muted), transparent 50%)', color: m.senderEmail === user?.email ? 'var(--primary-foreground)' : 'var(--foreground)', padding: '12px 18px', borderRadius: m.senderEmail === user?.email ? '20px 20px 4px 20px' : '20px 20px 20px 4px', maxWidth: '80%', boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }}>
                <div style={{ fontSize: "14px", fontWeight: "600", lineHeight: "1.5" }}>{m.content}</div>
                <div style={{ fontSize: "10px", marginTop: "4px", opacity: 0.7, textAlign: "right", fontWeight: "700" }}>{formatRelativeTime(m.timestamp)}</div>
              </div>
            ))}
          </div>
          <div style={{ padding: "16px", display: "flex", gap: "10px" }}>
            <input type="text" value={newMsg} onChange={e => setNewMsg(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSendMessage()} style={{ flex: 1, padding: "12px", borderRadius: "12px", border: `1px solid ${border}`, background: 'var(--background)', color: 'var(--foreground)' }} placeholder="Message..." />
            <button onClick={handleSendMessage} style={{ background: "var(--primary)", color: "var(--primary-foreground)", border: "none", padding: "0 20px", borderRadius: "12px" }}><Send size={18} /></button>
          </div>
        </div>
      )}

      {activeTab === "topic_detail" && selectedTopic && (
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, display: "flex", flexDirection: "column", background: "var(--background)", borderRadius: "24px", zIndex: 100 }}>
          <div style={{ padding: "16px 20px", borderBottom: `1px solid ${border}`, display: "flex", alignItems: "center", gap: "16px" }}>
            <button onClick={() => setActiveTab("forum")} style={{ background: "none", border: "none", color: textColor, cursor: "pointer" }}><ArrowLeft /></button>
            <div style={{ fontWeight: "700", color: textColor }}>{selectedTopic.title}</div>
          </div>
          <div style={{ flex: 1, overflowY: "auto", padding: "24px" }}>
            <p style={{ fontSize: "16px", color: textColor }}>{selectedTopic.content}</p>
            <div style={{ marginTop: "40px", display: "flex", flexDirection: "column", gap: "12px" }}>
              {selectedTopic.replies?.map((r: any, i: number) => (
                <div key={i} style={{ background: "color-mix(in srgb, var(--muted), transparent 70%)", padding: "16px", borderRadius: "12px", border: `1px solid ${border}` }}>
                  <div style={{ fontWeight: "700", fontSize: "13px", color: "var(--primary)", display: "flex", alignItems: "center", gap: "6px" }}>
                    <div style={{ width: "20px", height: "20px", borderRadius: "50%", background: "var(--primary)", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "10px" }}><User size={10} /></div>
                    Anonymous
                  </div>
                  <p style={{ margin: 0, fontSize: "14px", color: textColor }}>{r.content}</p>
                </div>
              ))}
            </div>
          </div>
          <div style={{ padding: "16px", display: "flex", gap: "10px" }}>
            <input type="text" value={newReply} onChange={e => setNewReply(e.target.value)} style={{ flex: 1, padding: "12px", borderRadius: "12px", border: `1px solid ${border}`, background: 'var(--background)', color: 'var(--foreground)' }} placeholder="Add a reply..." />
            <button onClick={handlePostReply} style={{ background: "var(--primary)", color: "var(--primary-foreground)", border: "none", padding: "0 20px", borderRadius: "12px" }}>Reply</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Messages;

