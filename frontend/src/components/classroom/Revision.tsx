import React, { useState, useRef, useEffect } from "react";
import { useAppContext } from "../../context/AppContext";
import QuickRevisionNotes from "./AIRevisionAssistant";
import PracticeQuiz, { QuizQuestion } from "./PracticeQuiz";
import RevisionQA from "./RevisionQA";
import RevisionQAHistory from "./RevisionQAHistory";
import { generateAdvancedQuiz } from "../../services/backendApi";
import { Loader2, GraduationCap, ChevronDown, CheckCircle, Trash2, Settings, FileText, Database, Brain, Cpu, Sparkles, MessageSquare, Plus, HelpCircle } from "lucide-react";
import { getAcademicYearBounds } from "../../lib/dateUtils";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";

const Revision = () => {
  const { 
    theme, 
    classroomCourses, 
    classroomAssignments, 
    classroomAnnouncements, 
    isClassroomLoading,
    syncClassroomData: syncData,
    revisionContext,
    setRevisionContext,
    pinnedCourseIds,
    togglePinnedCourse,
    activeClassroomCourses,
    backgroundQuizStatus,
    setBackgroundQuizStatus,
    addNotification
  } = useAppContext();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dynamicQuiz, setDynamicQuiz] = useState<QuizQuestion[] | null>(null);

  // Sync with background result
  useEffect(() => {
    if (backgroundQuizStatus.result) {
      setDynamicQuiz(backgroundQuizStatus.result);
      // Clean up result after taking it
      setBackgroundQuizStatus((prev: any) => ({ ...prev, result: undefined, isGenerating: false }));
    }
  }, [backgroundQuizStatus.result]);
  
  // Selection State
  const [selectedLocalFiles, setSelectedLocalFiles] = useState<File[]>([]);
  const [selectedDriveFiles, setSelectedDriveFiles] = useState<{id: string, name: string}[]>([]);
  const [difficulty, setDifficulty] = useState<string>("Medium");
  const [questionCount, setQuestionCount] = useState<number>(5);
  const [selectedCourseId, setSelectedCourseId] = useState<string>("");
  const [masterDifficulty, setMasterDifficulty] = useState<string>("Medium");
  const [activeTab, setActiveTab] = useState<"master" | "custom">("custom");
  const { startDate, endDate } = getAcademicYearBounds();

  const filteredCourses = activeClassroomCourses;

  // Effect to handle course selection from context or default
  useEffect(() => {
    if (revisionContext?.courseId) {
      setSelectedCourseId(revisionContext.courseId);
    } else if (filteredCourses.length > 0 && !selectedCourseId) {
      setSelectedCourseId(filteredCourses[0].id);
    }
  }, [revisionContext, filteredCourses]);

  const textColor = "var(--foreground)";
  const subColor = "var(--muted-foreground)";
  const uiBorder = "color-mix(in srgb, var(--border), transparent 50%)";
  
  // Classroom docs state
  const [availableDocs, setAvailableDocs] = useState<any[]>([]);
  const [showDocPicker, setShowDocPicker] = useState(false);
  const [expandedCourses, setExpandedCourses] = useState<Record<string, boolean>>({});

  const toggleCourse = (course: string) => {
    setExpandedCourses(prev => ({
      ...prev,
      [course]: !prev[course]
    }));
  };

  const [pendingCourse, setPendingCourse] = useState<string | null>(null);

  // --- NEW: Revision Context Consumption ---
  useEffect(() => {
    if (revisionContext) {
      const { courseName } = revisionContext;
      setPendingCourse(courseName);
      // Pre-open the UI
      setExpandedCourses(prev => ({ ...prev, [courseName]: true }));
      setShowDocPicker(true);
      // Clear global context
      setRevisionContext(null);
    }
  }, [revisionContext, setRevisionContext]);

  // --- NEW: Auto-Selection Logic ---
  useEffect(() => {
    if (pendingCourse && availableDocs.length > 0) {
      const docsToSelect = availableDocs.filter(d => d.courseName === pendingCourse);
      
      if (docsToSelect.length > 0) {
        const driveFiles = docsToSelect.map(doc => {
          let effectiveId = doc.id;
          if (!effectiveId && doc.url && doc.url.includes("drive.google.com")) {
            const match = doc.url.match(/\/d\/([^\/]+)/) || doc.url.match(/id=([^&]+)/);
            if (match) effectiveId = match[1];
          }
          return { id: effectiveId, name: doc.name };
        }).filter(f => f.id);

        if (driveFiles.length > 0) {
          setSelectedDriveFiles(prev => {
            const existingIds = new Set(prev.map(f => f.id));
            const newOnes = driveFiles.filter(f => !existingIds.has(f.id));
            return [...prev, ...newOnes];
          });
          toast.success(`Imported ${driveFiles.length} materials from ${pendingCourse}`);
        }
        setPendingCourse(null); // Fully handled
      }
    }
  }, [pendingCourse, availableDocs]);

  useEffect(() => {
    if (backgroundQuizStatus.isGenerating) {
      // Background logic handled by backgroundQuizStatus
      // but we can locally cycle statuses if needed, though better to do it once
      const statusInt = setInterval(() => {
        const statuses = [
          "Analyzing structure...", "Extracting concepts...", 
          "Synthesizing paths...", "Forging challenges...",
          "Optimizing retrieval...", "Powering networks..."
        ];
        const nextIdx = (statuses.indexOf(backgroundQuizStatus.status) + 1) % statuses.length;
        setBackgroundQuizStatus((prev: any) => ({ ...prev, status: statuses[nextIdx] }));
      }, 3000);

      return () => clearInterval(statusInt);
    }
  }, [backgroundQuizStatus.isGenerating]);

  // Initial sync
  useEffect(() => {
    syncData();
  }, []);

  // Process data from context
  useEffect(() => {
    if (activeClassroomCourses.length > 0) {
      const { startDate, endDate } = getAcademicYearBounds();
      const docs: any[] = [];
      
      activeClassroomCourses.forEach((c: any) => {
        const isPinned = pinnedCourseIds.includes(c.id);
        const assign = classroomAssignments[c.id] || [];
        const ann = classroomAnnouncements[c.id] || [];
        
        const processItems = (items: any[]) => {
          items.forEach((item: any) => {
            const postedDate = item.creationTime ? new Date(item.creationTime) : null;
            if (!isPinned && postedDate && (postedDate < startDate || postedDate > endDate)) return;

            if (item.files && Array.isArray(item.files)) {
              item.files.forEach((f: any) => {
                docs.push({ ...f, courseId: c.id, courseName: c.name });
              });
            }
          });
        };
        
        processItems(assign);
        processItems(ann);
      });
      
      const uniqueDocs = Array.from(new Map(docs.map(item => [item.id || item.url, item])).values());
      setAvailableDocs(uniqueDocs);
    }
  }, [activeClassroomCourses, classroomAssignments, classroomAnnouncements, pinnedCourseIds]);

  const loadingDocs = isClassroomLoading && availableDocs.length === 0;

  const handleLocalFileAdd = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setSelectedLocalFiles(prev => [...prev, ...files]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeLocalFile = (index: number) => {
    setSelectedLocalFiles(prev => prev.filter((_, i) => i !== index));
  };

  const removeDriveFile = (id: string) => {
    setSelectedDriveFiles(prev => prev.filter(f => f.id !== id));
  };

  const [showQA, setShowQA] = useState(false);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);

  const openQASession = (id: string) => {
    setActiveSessionId(id);
    setShowQA(true);
  };

  const startNewQA = () => {
    setActiveSessionId(Date.now().toString());
    setShowQA(true);
  };

  const handleGenerateMasteryQuiz = async () => {
    const course = classroomCourses.find(c => c.id === selectedCourseId);
    
    setBackgroundQuizStatus({
      isGenerating: true,
      progress: 0,
      status: "Initializing scanning...",
      courseName: course?.name || "Selected Course",
      result: undefined
    });

    try {
      const assignments = classroomAssignments[selectedCourseId] || [];
      const announcements = classroomAnnouncements[selectedCourseId] || [];
      const fileIds: string[] = [];
      const collect = (items: any[]) => {
        items.forEach(item => {
          if (item.files && Array.isArray(item.files)) {
            item.files.forEach((f: any) => {
              if (f.id) fileIds.push(f.id);
            });
          }
        });
      };
      collect(assignments);
      collect(announcements);
      
      if (fileIds.length === 0) {
        toast.error("No documents found in this course.");
        setBackgroundQuizStatus((prev: any) => ({ ...prev, isGenerating: false }));
        return;
      }
      
      // Background Progress Simulation
      const progInt = setInterval(() => {
        setBackgroundQuizStatus((prev: any) => {
          if (!prev.isGenerating || prev.progress >= 98) return prev;
          return { ...prev, progress: prev.progress + (prev.progress < 40 ? 4 : 1) };
        });
      }, 800);

      const result = await generateAdvancedQuiz({ 
        fileIds, 
        count: 50, 
        difficulty: masterDifficulty.toLowerCase() 
      });
      
      clearInterval(progInt);

      if (result && Array.isArray(result) && result.length > 0) {
        addNotification(`Success! Your 50Q Master Quiz for ${course?.name} is ready.`, 'classroom');
        setBackgroundQuizStatus((prev: any) => ({ ...prev, result, progress: 100, status: "Done!" }));
        toast.success(`Generated ${result.length} questions for ${course?.name}`);
      } else {
        throw new Error("Empty quiz result");
      }
    } catch (err) {
      console.error("Mastery quiz error:", err);
      toast.error("Failed to generate Master Quiz.");
      setBackgroundQuizStatus((prev: any) => ({ ...prev, isGenerating: false }));
    }
  };

  const generateQuiz = async () => {
    if (selectedLocalFiles.length === 0 && selectedDriveFiles.length === 0) {
      alert("Please select at least one document.");
      return;
    }

    setBackgroundQuizStatus({
      isGenerating: true,
      progress: 0,
      status: "Processing custom materials...",
      courseName: "Custom Session",
      result: undefined
    });

    try {
      // Progress simulation
      const progInt = setInterval(() => {
        setBackgroundQuizStatus((prev: any) => {
          if (!prev.isGenerating || prev.progress >= 95) return prev;
          return { ...prev, progress: prev.progress + 5 };
        });
      }, 500);

      const result = await generateAdvancedQuiz({
        files: selectedLocalFiles,
        fileIds: selectedDriveFiles.map(f => f.id),
        difficulty,
        count: questionCount
      });

      clearInterval(progInt);

      if (result && Array.isArray(result) && result.length > 0) {
        addNotification(`Success! Your custom quiz is ready.`, 'classroom');
        setBackgroundQuizStatus((prev: any) => ({ ...prev, result, progress: 100, status: "Done!" }));
      } else {
        alert("Failed to generate quiz.");
        setBackgroundQuizStatus((prev: any) => ({ ...prev, isGenerating: false }));
      }
    } catch (err: any) {
      console.error("Advanced quiz error:", err);
      alert("Error generating quiz.");
      setBackgroundQuizStatus((prev: any) => ({ ...prev, isGenerating: false }));
    }
  };

  return (
    <div style={{ padding: "20px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "24px" }}>
        <h2 style={{ fontSize: "28px", fontWeight: "800", color: textColor, margin: 0 }}>
          Revision Dashboard
        </h2>
        <div 
          title="Select course materials or upload PDFs to generate context-aware AI practice quizzes. Tip: Combine different documents for comprehensive tests."
          style={{ 
            width: "24px",
            height: "24px",
            borderRadius: "50%",
            background: "color-mix(in srgb, var(--primary), transparent 90%)", 
            color: "var(--primary)", 
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "help",
            border: "1px solid color-mix(in srgb, var(--primary), transparent 80%)",
            transition: "all 0.2s"
          }}
          onMouseEnter={e => {
            e.currentTarget.style.background = "var(--primary)";
            e.currentTarget.style.color = "white";
          }}
          onMouseLeave={e => {
            e.currentTarget.style.background = "color-mix(in srgb, var(--primary), transparent 90%)";
            e.currentTarget.style.color = "var(--primary)";
          }}
        >
          <HelpCircle size={14} />
        </div>
        <input 
          type="file" 
          ref={fileInputRef} 
          onChange={handleLocalFileAdd} 
          multiple 
          accept=".pdf,.doc,.docx,.txt" 
          style={{ display: "none" }} 
        />
      </div>
      
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
        gap: "24px",
        alignItems: "start"
      }}>
        {/* Left Column: Management & Selection */}
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          
          {/* Unified Study Configuration Card */}
          <div style={{
            background: "color-mix(in srgb, var(--card), transparent 30%)",
            backdropFilter: "blur(12px)",
            borderRadius: "24px",
            padding: "20px",
            border: `1px solid color-mix(in srgb, var(--border), transparent 50%)`,
            color: textColor,
            display: "flex",
            flexDirection: "column",
            gap: "16px",
            boxShadow: "0 20px 60px rgba(0,0,0,0.15)",
          }}>
            {/* Tab Switcher */}
            <div style={{ 
              display: 'flex', 
              background: 'color-mix(in srgb, var(--muted), transparent 70%)', 
              padding: '4px', 
              borderRadius: '12px',
              border: `1px solid ${uiBorder}`
            }}>
              {[
                { id: 'custom', label: 'Custom Session', icon: FileText, color: 'var(--secondary)' },
                { id: 'master', label: 'Master Quiz', icon: Sparkles, color: 'var(--primary)' }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  style={{
                    flex: 1,
                    padding: '8px 12px',
                    borderRadius: '8px',
                    border: 'none',
                    background: activeTab === tab.id ? 'white' : 'transparent',
                    color: activeTab === tab.id ? tab.color : subColor,
                    fontSize: '12px',
                    fontWeight: '800',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    boxShadow: activeTab === tab.id ? '0 4px 12px rgba(0,0,0,0.05)' : 'none',
                    transition: 'all 0.2s'
                  }}
                >
                  <tab.icon size={14} />
                  {tab.label}
                </button>
              ))}
            </div>

            {activeTab === 'master' ? (
              <motion.section 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                style={{ display: "flex", flexDirection: "column", gap: "12px" }}
              >
                <select
                  value={selectedCourseId}
                  onChange={e => setSelectedCourseId(e.target.value)}
                  style={{ width: "100%", padding: "12px", background: "var(--background)", border: `1px solid ${uiBorder}`, borderRadius: "10px", fontSize: "13px", color: textColor, fontWeight: "600" }}
                >
                  <option value="">Select Course...</option>
                  {filteredCourses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                
                <div style={{ display: "flex", gap: "10px" }}>
                  <div style={{ flex: 1, display: "flex", gap: "4px", background: 'color-mix(in srgb, var(--muted), transparent 80%)', padding: '4px', borderRadius: '10px' }}>
                    {["Medium", "Hard"].map(lv => (
                      <button key={lv} onClick={() => setMasterDifficulty(lv)} style={{
                        flex: 1, padding: "8px", fontSize: "11px", fontWeight: "800", borderRadius: "6px", cursor: "pointer",
                        background: masterDifficulty === lv ? "var(--primary)" : "transparent",
                        color: masterDifficulty === lv ? "white" : subColor,
                        border: 'none', transition: "all 0.2s"
                      }}>
                        {lv === "Hard" ? "🔥 Master" : "⭐ Normal"}
                      </button>
                    ))}
                  </div>
                  <button onClick={handleGenerateMasteryQuiz} disabled={!selectedCourseId || backgroundQuizStatus.isGenerating} style={{
                    flex: 1, padding: "12px", background: backgroundQuizStatus.isGenerating ? "var(--muted)" : "linear-gradient(135deg, var(--secondary), var(--primary))",
                    color: "white", border: "none", borderRadius: "10px", fontSize: "12px", fontWeight: "900", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px"
                  }}>
                    {backgroundQuizStatus.isGenerating ? <Loader2 size={14} className="animate-spin" /> : <GraduationCap size={16} />}
                    GENERATE 50Q
                  </button>
                </div>
              </motion.section>
            ) : (
              <motion.section 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                style={{ display: "flex", flexDirection: "column", gap: "16px" }}
              >
                <div style={{ display: "flex", gap: "8px" }}>
                  <button onClick={() => fileInputRef.current?.click()} style={{ flex: 1, padding: "10px", background: "color-mix(in srgb, var(--primary), transparent 94%)", color: "var(--primary)", border: "1px dashed var(--primary)", borderRadius: "10px", fontSize: "12px", fontWeight: "800", cursor: "pointer", display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                    <Plus size={14} /> Documents
                  </button>
                  <button onClick={() => setShowDocPicker(!showDocPicker)} style={{ flex: 1, padding: "10px", background: "color-mix(in srgb, var(--secondary), transparent 94%)", color: "var(--secondary)", border: "1px dashed var(--secondary)", borderRadius: "10px", fontSize: "12px", fontWeight: "800", cursor: "pointer", display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                    <Database size={14} /> Classroom
                  </button>
                </div>

                {showDocPicker && (
                  <div style={{ background: "color-mix(in srgb, var(--muted), transparent 92%)", borderRadius: "12px", maxHeight: "180px", overflowY: "auto", padding: "12px", border: `1px solid ${uiBorder}` }}>
                    {Object.entries(availableDocs.reduce((acc, doc) => {
                      const c = doc.courseName || "Other";
                      if (!acc[c]) acc[c] = []; acc[c].push(doc); return acc;
                    }, {} as Record<string, any[]>)
                    ).map(([course, docs]: [string, any[]]) => {
                      const isExpanded = !!expandedCourses[course];
                      return (
                        <div key={course} style={{ marginBottom: "6px" }}>
                          <div onClick={() => toggleCourse(course)} style={{ padding: "8px 12px", fontSize: "12px", fontWeight: "900", borderRadius: "8px", background: isExpanded ? "color-mix(in srgb, var(--secondary), transparent 85%)" : "transparent", color: isExpanded ? "var(--secondary)" : textColor, cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <span>{course}</span> <ChevronDown size={14} style={{ transform: isExpanded ? "rotate(180deg)" : "none" }} />
                          </div>
                          {isExpanded && (
                            <div style={{ padding: "4px 0", display: "flex", flexDirection: "column", gap: "4px" }}>
                              {docs.map((doc, idx) => {
                                let effectiveId = doc.id;
                                if (!effectiveId && doc.url?.includes("drive.google.com")) {
                                  const match = doc.url.match(/\/d\/([^\/]+)/) || doc.url.match(/id=([^&]+)/);
                                  if (match) effectiveId = match[1];
                                }
                                const isSelected = !!selectedDriveFiles.find(f => f.id === effectiveId);
                                return (
                                  <div key={idx} onClick={() => { if (effectiveId && !isSelected) setSelectedDriveFiles(prev => [...prev, {id: effectiveId, name: doc.name}]); }} style={{ padding: "8px 12px", fontSize: "11px", borderRadius: "8px", cursor: isSelected ? "default" : "pointer", background: isSelected ? "color-mix(in srgb, var(--secondary), transparent 90%)" : "transparent", color: isSelected ? "var(--secondary)" : textColor, display: "flex", alignItems: "center", gap: "8px" }}>
                                    {isSelected ? <CheckCircle size={12} /> : <div style={{ width: "4px", height: "4px", borderRadius: "50%", background: "var(--primary)", opacity: 0.5 }} />}
                                    <span style={{ flex: 1, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{doc.name}</span>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                <div style={{ display: "flex", overflowX: 'auto', gap: "8px", padding: "4px", minHeight: "32px", scrollbarWidth: 'none' }}>
                  {[...selectedLocalFiles, ...selectedDriveFiles].map((f, i) => (
                    <div key={i} style={{ flexShrink: 0, display: "flex", alignItems: "center", gap: "6px", padding: "6px 10px", background: "white", borderRadius: "12px", fontSize: "10px", color: "var(--foreground)", border: `1px solid ${uiBorder}`, fontWeight: "800" }}>
                      <span style={{ maxWidth: "100px", overflow: "hidden", textOverflow: "ellipsis" }}>{f.name}</span>
                      <Trash2 size={12} style={{ cursor: "pointer", opacity: 0.6 }} onClick={() => (f as File).lastModified ? removeLocalFile(i) : removeDriveFile((f as any).id)} />
                    </div>
                  ))}
                  {[...selectedLocalFiles, ...selectedDriveFiles].length === 0 && <p style={{ margin: "auto", fontSize: "11px", color: subColor, opacity: 0.5 }}>No items staged</p>}
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "16px" }}>
                  <div>
                    <label style={{ display: "block", fontSize: "10px", fontWeight: "900", marginBottom: "6px", opacity: 0.6, letterSpacing: "1px", textTransform: 'uppercase' }}>Difficulty</label>
                    <div style={{ display: "flex", gap: "4px", background: 'color-mix(in srgb, var(--muted), transparent 80%)', padding: '3px', borderRadius: '8px' }}>
                      {["Easy", "Med", "Hard"].map(lv => (
                        <button key={lv} onClick={() => setDifficulty(lv === "Med" ? "Medium" : lv)} style={{ 
                          flex: 1, padding: "6px", borderRadius: "6px", fontSize: "10px", fontWeight: "900", cursor: "pointer", 
                          border: 'none',
                          background: (difficulty === lv || (difficulty === "Medium" && lv === "Med")) ? "var(--secondary)" : "transparent", 
                          color: (difficulty === lv || (difficulty === "Medium" && lv === "Med")) ? "white" : subColor,
                          transition: "all 0.2s"
                        }}>
                          {lv}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "4px" }}>
                      <label style={{ fontSize: "10px", fontWeight: "900", opacity: 0.6, letterSpacing: "1px", textTransform: 'uppercase' }}>Count</label>
                      <span style={{ fontSize: "14px", fontWeight: "900", color: "var(--secondary)" }}>{questionCount}</span>
                    </div>
                    <input 
                      type="range" min="5" max="30" step="1" 
                      value={questionCount} 
                      onChange={(e) => setQuestionCount(parseInt(e.target.value))} 
                      style={{ width: "100%", accentColor: "var(--secondary)", cursor: "pointer", height: "4px" }} 
                    />
                  </div>
                </div>

                <button onClick={generateQuiz} disabled={backgroundQuizStatus.isGenerating || (selectedLocalFiles.length === 0 && selectedDriveFiles.length === 0)} style={{
                  width: "100%", padding: "14px", background: backgroundQuizStatus.isGenerating ? "var(--muted)" : "linear-gradient(135deg, var(--primary), var(--secondary))",
                  color: "white", border: "none", borderRadius: "12px", fontSize: "13px", fontWeight: "900", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", boxShadow: "0 8px 16px color-mix(in srgb, var(--primary), transparent 80%)"
                }}>
                  {backgroundQuizStatus.isGenerating ? <Loader2 size={16} className="animate-spin" /> : <><Cpu size={16} /> START SESSION</>}
                </button>
              </motion.section>
            )}
          </div>

          <RevisionQAHistory onOpenSession={openQASession} onNewChat={startNewQA} />
        </div>

        {/* Right Column: Quiz Display & Notes - FULL HEIGHT STRETCH */}
        <div style={{ display: "flex", flexDirection: "column", gap: "24px", flex: 1 }}>
          <div style={{ 
            flex: 1, 
            display: "flex", 
            flexDirection: "column", 
            background: "color-mix(in srgb, var(--card), transparent 40%)",
            borderRadius: "32px",
            border: `1px solid color-mix(in srgb, var(--border), transparent 50%)`,
            overflow: "hidden"
          }}>
            <PracticeQuiz dynamicQuestions={dynamicQuiz} hideMastery={true} />
          </div>
          <QuickRevisionNotes />
        </div>
      </div>

      {/* --- NEW: Sophisticated Background Progress Pill --- */}
      <AnimatePresence>
        {backgroundQuizStatus.isGenerating && (
          <motion.div
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 50, opacity: 0 }}
            style={{
              position: "fixed",
              bottom: "30px",
              right: "30px",
              zIndex: 1000,
              background: "var(--card)",
              padding: "16px 20px",
              borderRadius: "20px",
              border: `1px solid var(--border)`,
              boxShadow: "0 20px 40px rgba(0,0,0,0.3)",
              display: "flex",
              alignItems: "center",
              gap: "16px",
              width: "300px"
            }}
          >
            <div style={{ position: "relative", width: "40px", height: "40px" }}>
               <svg style={{ transform: "rotate(-90deg)", width: "40px", height: "40px" }}>
                  <circle cx="20" cy="20" r="18" fill="none" stroke="color-mix(in srgb, var(--primary), transparent 90%)" strokeWidth="4" />
                  <motion.circle cx="20" cy="20" r="18" fill="none" stroke="var(--primary)" strokeWidth="4" 
                    strokeDasharray="113"
                    initial={{ strokeDashoffset: 113 }}
                    animate={{ strokeDashoffset: 113 - (113 * backgroundQuizStatus.progress / 100) }}
                  />
               </svg>
               <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Brain size={16} color="var(--primary)" />
               </div>
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
               <h4 style={{ margin: 0, fontSize: "14px", fontWeight: "800", color: textColor, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{backgroundQuizStatus.courseName}</h4>
               <p style={{ margin: 0, fontSize: "11px", color: subColor, fontWeight: "600" }}>{backgroundQuizStatus.status} {backgroundQuizStatus.progress}%</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {showQA && (
          <RevisionQA 
            files={selectedLocalFiles}
            fileIds={selectedDriveFiles.map(f => f.id)}
            isOpen={showQA}
            onClose={() => setShowQA(false)}
            activeSessionId={activeSessionId}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default Revision;
