import React, { useState, useRef, useEffect } from "react";
import { Send, Loader2, Bot, User, Trash2, Sparkles, MessageSquare, Brain, X, Maximize2, Minimize2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface Message {
  id: string;
  type: 'ai' | 'user';
  content: string;
  timestamp: Date;
}

interface RevisionQAProps {
  files: File[];
  fileIds: string[];
  isOpen: boolean;
  onClose: () => void;
  activeSessionId: string | null;
}

const RevisionQA: React.FC<RevisionQAProps> = ({ files, fileIds, isOpen, onClose, activeSessionId }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Load specific session or default
  useEffect(() => {
    if (isOpen) {
      if (activeSessionId) {
        const saved = localStorage.getItem(`revision_qa_session_${activeSessionId}`);
        if (saved) {
          try {
            const parsed = JSON.parse(saved);
            setMessages(parsed.map((m: any) => ({ ...m, timestamp: new Date(m.timestamp) })));
          } catch (e) { setMessages([]); }
          return;
        }
      }
      
      // Default welcome
      setMessages([
        {
          id: '1',
          type: 'ai',
          content: "Hello! I'm your AI Academic Assistant. Ask me anything about your selected documents, or any general academic question!",
          timestamp: new Date()
        }
      ]);
    }
  }, [activeSessionId, isOpen]);

  // Save current session
  useEffect(() => {
    if (activeSessionId && messages.length > 1) { // Only save if more than welcome msg
      localStorage.setItem(`revision_qa_session_${activeSessionId}`, JSON.stringify(messages));
      
      // Update session metadata
      const sessions = JSON.parse(localStorage.getItem("revision_qa_sessions") || "[]");
      const existing = sessions.find((s: any) => s.id === activeSessionId);
      
      if (existing) {
        existing.lastMessage = messages[messages.length - 1].content.slice(0, 50);
        existing.timestamp = new Date().toISOString();
      } else {
        sessions.unshift({
          id: activeSessionId,
          title: messages[1]?.content.slice(0, 25) + "...",
          lastMessage: messages[messages.length - 1].content.slice(0, 50),
          timestamp: new Date().toISOString()
        });
      }
      localStorage.setItem("revision_qa_sessions", JSON.stringify(sessions.slice(0, 20))); // Keep last 20
      window.dispatchEvent(new CustomEvent('revisionSessionsUpdated'));
    }
  }, [messages, activeSessionId]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const handleSend = async () => {
    if (!input.trim() || isTyping) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      type: 'user',
      content: input,
      timestamp: new Date()
    };
    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setIsTyping(true);

    try {
      const { simplifyText } = await import("../../services/backendApi");
      
      let prompt = input;
      if (files.length > 0 || fileIds.length > 0) {
        prompt = `[CONTEXT: You are analyzing ${files.length + fileIds.length} university documents. ${files.map(f => f.name).join(", ")}] Question: ${input}`;
      }

      const response = await simplifyText(prompt); 
      
      const aiMsg: Message = {
        id: (Date.now() + 1).toString(),
        type: 'ai',
        content: response || "I'm sorry, I couldn't process that request right now.",
        timestamp: new Date()
      };
      setMessages(prev => [...prev, aiMsg]);
    } catch (err) {
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        type: 'ai',
        content: "I encountered an error while processing your doubt. Please try again.",
        timestamp: new Date()
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div style={{
      position: "fixed",
      top: 0, left: 0, right: 0, bottom: 0,
      zIndex: 10000,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "20px"
    }}>
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        style={{
          position: "absolute",
          top: 0, left: 0, right: 0, bottom: 0,
          background: "rgba(0,0,0,0.6)",
          backdropFilter: "blur(4px)"
        }}
      />
      
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        style={{
          width: "100%",
          maxWidth: "800px",
          height: "80vh",
          background: "var(--background)",
          borderRadius: "24px",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.5)",
          border: "1px solid var(--border)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          position: "relative",
          zIndex: 1
        }}
      >
        {/* Header */}
        <div style={{
          padding: "20px 24px",
          background: "linear-gradient(135deg, var(--primary), var(--secondary))",
          color: "white",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexShrink: 0
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <Brain size={24} />
            <div>
              <h3 style={{ margin: 0, fontSize: "18px", fontWeight: "700" }}>AI Academic Assistant</h3>
              <p style={{ margin: 0, fontSize: "12px", opacity: 0.8 }}>
                Exploring {files.length + fileIds.length} materials
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            style={{ 
              background: "rgba(255,255,255,0.2)", 
              border: "none", 
              color: "white", 
              width: "36px", 
              height: "36px", 
              borderRadius: "12px", 
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transition: "all 0.2s"
            }}
            onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.3)"}
            onMouseLeave={e => e.currentTarget.style.background = "rgba(255,255,255,0.2)"}
          >
            <X size={20} />
          </button>
        </div>

        {/* Messages */}
        <div 
          ref={scrollRef}
          style={{
            flex: 1,
            padding: "24px",
            overflowY: "auto",
            display: "flex",
            flexDirection: "column",
            gap: "24px",
            background: "color-mix(in srgb, var(--background), var(--muted) 20%)"
          }}
        >
          <AnimatePresence>
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: msg.type === 'user' ? "flex-end" : "flex-start",
                  gap: "8px",
                  maxWidth: "85%",
                  alignSelf: msg.type === 'user' ? "flex-end" : "flex-start"
                }}
              >
                <div style={{ 
                  display: "flex", 
                  alignItems: "center", 
                  gap: "8px",
                  flexDirection: msg.type === 'user' ? "row-reverse" : "row"
                }}>
                  <div style={{
                    width: "32px",
                    height: "32px",
                    borderRadius: "50%",
                    background: msg.type === 'ai' ? "var(--primary)" : "var(--secondary)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "white",
                    boxShadow: "0 2px 5px rgba(0,0,0,0.1)"
                  }}>
                    {msg.type === 'ai' ? <Bot size={18} /> : <User size={18} />}
                  </div>
                  <span style={{ fontSize: "11px", fontWeight: "700", opacity: 0.6, letterSpacing: "0.5px" }}>
                    {msg.type === 'ai' ? "ACADEMIC AI" : "YOU"}
                  </span>
                </div>
                
                {msg.type === 'ai' ? (
                  <div style={{
                    padding: "20px",
                    borderRadius: "4px 20px 20px 20px",
                    background: "var(--card)",
                    color: "var(--foreground)",
                    fontSize: "14px",
                    lineHeight: "1.6",
                    boxShadow: "0 4px 20px rgba(0,0,0,0.05)",
                    border: "1px solid var(--border)",
                    whiteSpace: "pre-wrap"
                  }}>
                    {msg.content.split('\n').map((line, i) => {
                      const parts = line.split(/(\*\*.*?\*\*)/g);
                      const formattedLine = parts.map((part, j) => {
                        if (part.startsWith('**') && part.endsWith('**')) {
                          return <strong key={j} style={{ color: "var(--primary)" }}>{part.slice(2, -2)}</strong>;
                        }
                        return part;
                      });

                      if (line.trim().startsWith('* ') || line.trim().startsWith('- ')) {
                        return (
                          <div key={i} style={{ display: "flex", gap: "8px", margin: "6px 0 6px 12px" }}>
                            <span style={{ color: "var(--secondary)" }}>•</span>
                            <span>{formattedLine}</span>
                          </div>
                        );
                      }

                      if (/^\d+\. /.test(line.trim())) {
                        return <div key={i} style={{ margin: "6px 0 6px 12px", fontWeight: "600" }}>{formattedLine}</div>;
                      }

                      return <div key={i} style={{ marginBottom: line.trim() === "" ? "16px" : "8px" }}>{formattedLine}</div>;
                    })}
                  </div>
                ) : (
                  <div style={{
                    padding: "12px 18px",
                    borderRadius: "20px 4px 20px 20px",
                    background: "var(--secondary)",
                    color: "white",
                    fontSize: "14px",
                    fontWeight: "500",
                    boxShadow: "0 4px 10px color-mix(in srgb, var(--secondary), transparent 80%)"
                  }}>
                    {msg.content}
                  </div>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
          {isTyping && (
            <div style={{ display: "flex", alignItems: "center", gap: "10px", color: "var(--muted-foreground)", paddingLeft: "12px" }}>
              <div style={{ display: "flex", gap: "4px" }}>
                {[0, 1, 2].map(i => (
                  <motion.div
                    key={i}
                    animate={{ y: [0, -5, 0] }}
                    transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.1 }}
                    style={{ width: "6px", height: "6px", background: "var(--primary)", borderRadius: "50%", opacity: 0.6 }}
                  />
                ))}
              </div>
              <span style={{ fontSize: "13px", fontWeight: "600", letterSpacing: "1px" }}>AI IS SYNTHESIZING...</span>
            </div>
          )}
        </div>

        {/* Input */}
        <div style={{
          padding: "24px",
          background: "var(--card)",
          borderTop: "1px solid var(--border)",
          display: "flex",
          gap: "16px",
          alignItems: "flex-end"
        }}>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Ask a question about your documents..."
            style={{
              flex: 1,
              padding: "14px 20px",
              background: "var(--background)",
              color: "var(--foreground)",
              border: "1px solid var(--border)",
              borderRadius: "16px",
              resize: "none",
              height: "56px",
              fontSize: "14px",
              outline: "none",
              transition: "border-color 0.2s"
            }}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isTyping}
            style={{
              width: "56px",
              height: "56px",
              borderRadius: "18px",
              background: "linear-gradient(135deg, var(--primary), var(--secondary))",
              color: "white",
              border: "none",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transition: "all 0.2s",
              boxShadow: "0 8px 15px rgba(0,0,0,0.1)",
              opacity: (!input.trim() || isTyping) ? 0.5 : 1
            }}
          >
            <Send size={24} />
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export default RevisionQA;
