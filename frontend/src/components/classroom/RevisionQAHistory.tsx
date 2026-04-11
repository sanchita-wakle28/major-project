import React, { useState, useEffect } from "react";
import { MessageSquare, Clock, Trash2, ChevronRight, Brain } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface ChatSession {
  id: string;
  title: string;
  lastMessage: string;
  timestamp: string;
}

interface RevisionQAHistoryProps {
  onOpenSession: (id: string) => void;
  onNewChat: () => void;
}

const RevisionQAHistory: React.FC<RevisionQAHistoryProps> = ({ onOpenSession, onNewChat }) => {
  const [sessions, setSessions] = useState<ChatSession[]>([]);

  const loadSessions = () => {
    const saved = localStorage.getItem("revision_qa_sessions");
    if (saved) {
      try {
        setSessions(JSON.parse(saved));
      } catch (e) { setSessions([]); }
    }
  };

  useEffect(() => {
    loadSessions();
    window.addEventListener('revisionSessionsUpdated', loadSessions);
    return () => window.removeEventListener('revisionSessionsUpdated', loadSessions);
  }, []);

  const deleteSession = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (window.confirm("Delete this conversation?")) {
      const updated = sessions.filter(s => s.id !== id);
      setSessions(updated);
      localStorage.setItem("revision_qa_sessions", JSON.stringify(updated));
      localStorage.removeItem(`revision_qa_session_${id}`);
    }
  };

  return (
    <div style={{
      background: "color-mix(in srgb, var(--card), transparent 30%)",
      backdropFilter: "blur(12px)",
      borderRadius: "20px",
      padding: "24px",
      border: `1px solid color-mix(in srgb, var(--border), transparent 50%)`,
      color: "var(--foreground)",
      height: "500px",
      display: "flex",
      flexDirection: "column"
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <h3 style={{ fontSize: "16px", fontWeight: "700", display: "flex", alignItems: "center", gap: "10px", margin: 0 }}>
          <MessageSquare size={18} color="var(--primary)" /> AI Chat History
        </h3>
        <button 
          onClick={onNewChat}
          style={{
            padding: "6px 12px",
            background: "color-mix(in srgb, var(--primary), transparent 90%)",
            color: "var(--primary)",
            border: "1px solid var(--primary)",
            borderRadius: "8px",
            fontSize: "12px",
            fontWeight: "700",
            cursor: "pointer",
            transition: "all 0.2s"
          }}
          onMouseEnter={e => { e.currentTarget.style.background = "var(--primary)"; e.currentTarget.style.color = "white"; }}
          onMouseLeave={e => { e.currentTarget.style.background = "color-mix(in srgb, var(--primary), transparent 90%)"; e.currentTarget.style.color = "var(--primary)"; }}
        >
          + New Chat
        </button>
      </div>

      <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: "10px" }}>
        {sessions.length === 0 ? (
          <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", opacity: 0.5, textAlign: "center", padding: "20px" }}>
            <Brain size={40} style={{ marginBottom: "12px", opacity: 0.3 }} />
            <p style={{ fontSize: "13px" }}>No previous conversations found. Start a new chat to begin!</p>
          </div>
        ) : (
          <AnimatePresence>
            {sessions.map((session) => (
              <motion.div
                key={session.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                onClick={() => onOpenSession(session.id)}
                style={{
                  padding: "14px",
                  borderRadius: "12px",
                  background: "color-mix(in srgb, var(--muted), transparent 85%)",
                  border: "1px solid color-mix(in srgb, var(--border), transparent 70%)",
                  cursor: "pointer",
                  transition: "all 0.2s",
                  display: "flex",
                  flexDirection: "column",
                  gap: "6px",
                  position: "relative"
                }}
                onMouseEnter={e => e.currentTarget.style.border = "1px solid var(--primary)"}
                onMouseLeave={e => e.currentTarget.style.border = "1px solid color-mix(in srgb, var(--border), transparent 70%)"}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: "14px", fontWeight: "700", color: "var(--primary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "180px" }}>
                    {session.title}
                  </span>
                  <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                    <span style={{ fontSize: "10px", opacity: 0.5 }}>
                      {new Date(session.timestamp).toLocaleDateString()}
                    </span>
                    <Trash2 
                      size={14} 
                      color="var(--destructive)" 
                      style={{ opacity: 0.6, cursor: "pointer" }} 
                      onClick={(e) => deleteSession(e, session.id)}
                    />
                  </div>
                </div>
                <p style={{ margin: 0, fontSize: "12px", opacity: 0.7, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {session.lastMessage}
                </p>
              </motion.div>
            ))}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
};

export default RevisionQAHistory;
