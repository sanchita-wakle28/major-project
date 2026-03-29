import React, { useState, useRef, useEffect } from "react";
import { useAppContext } from "../../context/AppContext";
import QuickRevisionNotes from "./AIRevisionAssistant";
import PracticeQuiz, { QuizQuestion } from "./PracticeQuiz";
import { generateAdvancedQuiz } from "../../services/backendApi";
import { Loader2, GraduationCap, ChevronDown, CheckCircle, Trash2, Settings, FileText, Database, Brain, Cpu, Sparkles } from "lucide-react";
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
    setRevisionContext
  } = useAppContext();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [dynamicQuiz, setDynamicQuiz] = useState<QuizQuestion[] | null>(null);
  
  // Selection State
  const [selectedLocalFiles, setSelectedLocalFiles] = useState<File[]>([]);
  const [selectedDriveFiles, setSelectedDriveFiles] = useState<{id: string, name: string}[]>([]);
  const [difficulty, setDifficulty] = useState<string>("Medium");
  const [questionCount, setQuestionCount] = useState<number>(5);

  const textColor = "hsl(var(--foreground))";
  const subColor = "hsl(var(--muted-foreground))";
  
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

  // --- NEW: Loading Status Cycle ---
  const [statusIndex, setStatusIndex] = useState(0);
  const statuses = [
    "Analyzing document structure...",
    "Extracting core concepts...",
    "Synthesizing logical paths...",
    "Forging academic challenges...",
    "Optimizing knowledge retrieval...",
    "Powering up neural networks..."
  ];

  useEffect(() => {
    if (isGenerating) {
      const interval = setInterval(() => {
        setStatusIndex(prev => (prev + 1) % statuses.length);
      }, 2500);
      return () => clearInterval(interval);
    } else {
      setStatusIndex(0);
    }
  }, [isGenerating]);

  // Initial sync
  useEffect(() => {
    syncData();
  }, []);

  // Process data from context
  useEffect(() => {
    if (classroomCourses.length > 0) {
      const { startDate, endDate } = getAcademicYearBounds();
      const docs: any[] = [];
      
      classroomCourses.forEach((c: any) => {
        const assign = classroomAssignments[c.id] || [];
        const ann = classroomAnnouncements[c.id] || [];
        
        const processItems = (items: any[]) => {
          items.forEach((item: any) => {
            const postedDate = item.creationTime ? new Date(item.creationTime) : null;
            if (postedDate && (postedDate < startDate || postedDate > endDate)) return;

            if (item.files && Array.isArray(item.files)) {
              item.files.forEach((f: any) => {
                docs.push({ ...f, courseName: c.name });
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
  }, [classroomCourses, classroomAssignments, classroomAnnouncements]);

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

  const generateQuiz = async () => {
    if (selectedLocalFiles.length === 0 && selectedDriveFiles.length === 0) {
      alert("Please select at least one document.");
      return;
    }

    setIsGenerating(true);
    setDynamicQuiz(null);
    try {
      const result = await generateAdvancedQuiz({
        files: selectedLocalFiles,
        fileIds: selectedDriveFiles.map(f => f.id),
        difficulty,
        count: questionCount
      });

      if (result && Array.isArray(result) && result.length > 0) {
        setDynamicQuiz(result);
      } else {
        alert("Failed to generate quiz. Try different documents or lower the question count.");
      }
    } catch (err: any) {
      console.error("Advanced quiz error:", err);
      alert("Error: " + (err?.message || "Generation failed."));
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div style={{ padding: "20px" }}>
      <h2 style={{ fontSize: "24px", fontWeight: "600", color: textColor, marginBottom: "20px" }}>
        Advanced AI Revision
      </h2>
      
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
        gap: "24px",
        alignItems: "start"
      }}>
        {/* Left Column: Management & Selection */}
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          
          {/* File Selection Card */}
          <div style={{
            background: "hsl(var(--card) / 0.7)",
            backdropFilter: "blur(12px)",
            borderRadius: "16px",
            padding: "24px",
            border: `1px solid hsl(var(--border) / 0.5)`,
            color: textColor
          }}>
            <h3 style={{ fontSize: "16px", fontWeight: "700", marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
              <FileText size={18} color="hsl(var(--primary))" /> Select Materials
            </h3>
            
            <div style={{ display: "flex", gap: "10px", marginBottom: "20px" }}>
              <button 
                onClick={() => fileInputRef.current?.click()}
                style={{
                  flex: 1,
                  padding: "10px",
                  background: "hsl(var(--primary) / 0.1)",
                  color: "hsl(var(--primary))",
                  border: "1px dashed hsl(var(--primary))",
                  borderRadius: "10px",
                  fontSize: "13px",
                  fontWeight: "600",
                  cursor: "pointer",
                  transition: "all 0.2s"
                }}
              >
                + Local File
              </button>
              <button 
                onClick={() => setShowDocPicker(!showDocPicker)}
                style={{
                  flex: 1,
                  padding: "10px",
                  background: "hsl(var(--secondary) / 0.1)",
                  color: "hsl(var(--secondary))",
                  border: "1px dashed hsl(var(--secondary))",
                  borderRadius: "10px",
                  fontSize: "13px",
                  fontWeight: "600",
                  cursor: "pointer",
                  transition: "all 0.2s"
                }}
              >
                + Classroom
              </button>
            </div>

            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleLocalFileAdd}
              multiple
              accept=".txt,.pdf,.docx"
              style={{ display: "none" }} 
            />

            {/* Doc Picker Dropdown - NOW ACCORDION */}
            {showDocPicker && (
              <div style={{
                marginBottom: "16px",
                background: "hsl(var(--muted) / 0.15)",
                borderRadius: "12px",
                border: `1px solid hsl(var(--border) / 0.5)`,
                maxHeight: "350px",
                overflowY: "auto",
                padding: "12px",
                textAlign: "left",
                boxShadow: "inset 0 2px 8px rgba(0,0,0,0.1)"
              }}>
                {availableDocs.length === 0 ? (
                  <div style={{ padding: "16px", textAlign: "center", fontSize: "12px", color: subColor }}>No docs found</div>
                ) : (
                  Object.entries(
                    availableDocs.reduce((acc, doc) => {
                      const course = doc.courseName || "Other";
                      if (!acc[course]) acc[course] = [];
                      acc[course].push(doc);
                      return acc;
                    }, {} as Record<string, any[]>)
                  ).map(([course, docs]: [string, any[]]) => {
                    const isExpanded = !!expandedCourses[course];
                    return (
                      <div key={course} style={{ marginBottom: "8px" }}>
                        <div 
                          onClick={() => toggleCourse(course)}
                          style={{ 
                            padding: "10px 14px", 
                            fontSize: "13px", 
                            fontWeight: "700", 
                            color: isExpanded ? "hsl(var(--secondary))" : textColor, 
                            background: isExpanded ? "hsl(var(--secondary) / 0.1)" : "hsl(var(--muted) / 0.1)", 
                            borderRadius: "10px", 
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            transition: "all 0.2s"
                          }}
                        >
                          <span>{course}</span>
                          <ChevronDown size={14} style={{ transform: isExpanded ? "rotate(180deg)" : "none", transition: "transform 0.2s" }} />
                        </div>
                        
                        {isExpanded && (docs.length > 0) && (
                          <div style={{ padding: "4px 6px", display: "flex", flexDirection: "column", gap: "4px", marginTop: "4px" }}>
                            {docs.map((doc, idx) => {
                              let effectiveId = doc.id;
                              if (!effectiveId && doc.url && doc.url.includes("drive.google.com")) {
                                const match = doc.url.match(/\/d\/([^\/]+)/) || doc.url.match(/id=([^&]+)/);
                                if (match) effectiveId = match[1];
                              }
                              const isSelected = !!selectedDriveFiles.find(f => f.id === effectiveId);
                              
                              return (
                                <div 
                                  key={idx}
                                  onClick={() => {
                                    if (effectiveId && !isSelected) {
                                      setSelectedDriveFiles(prev => [...prev, {id: effectiveId, name: doc.name}]);
                                    }
                                  }}
                                  style={{ 
                                    padding: "8px 12px", 
                                    fontSize: "12px", 
                                    cursor: isSelected ? "default" : "pointer", 
                                    borderRadius: "8px", 
                                    background: isSelected ? "hsl(var(--secondary) / 0.15)" : "transparent",
                                    color: isSelected ? "hsl(var(--secondary))" : textColor,
                                    border: isSelected ? "1px solid hsl(var(--secondary) / 0.3)" : "1px solid transparent",
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "8px",
                                    transition: "all 0.2s" 
                                  }}
                                  onMouseEnter={e => { if(!isSelected) e.currentTarget.style.background = "hsl(var(--muted)/0.2)"; }}
                                  onMouseLeave={e => { if(!isSelected) e.currentTarget.style.background = "transparent"; }}
                                >
                                  {isSelected ? <CheckCircle size={12} /> : <div style={{ width: "6px", height: "6px", borderRadius: "50%", background: "hsl(var(--primary))", opacity: 0.5 }} />}
                                  <span style={{ flex: 1, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{doc.name}</span>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* Selection List */}
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {[...selectedLocalFiles, ...selectedDriveFiles].length === 0 && (
                <div style={{ textAlign: "center", padding: "20px", fontSize: "13px", color: subColor, border: `1px solid hsl(var(--border) / 0.3)`, borderRadius: "10px" }}>
                  No materials selected yet
                </div>
              )}
              {selectedLocalFiles.map((f, i) => (
                <div key={`local-${i}`} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 12px", background: "hsl(var(--muted) / 0.15)", borderRadius: "8px", border: `1px solid hsl(var(--border) / 0.3)` }}>
                  <span style={{ fontSize: "12px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "200px" }}>{f.name}</span>
                  <Trash2 size={14} color="hsl(var(--destructive))" style={{ cursor: "pointer" }} onClick={() => removeLocalFile(i)} />
                </div>
              ))}
              {selectedDriveFiles.map((f, i) => (
                <div key={`drive-${i}`} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 12px", background: "hsl(var(--secondary) / 0.15)", borderRadius: "8px", border: `1px solid hsl(var(--secondary) / 0.3)` }}>
                  <span style={{ fontSize: "12px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "200px", color: "hsl(var(--secondary))" }}>{f.name}</span>
                  <Trash2 size={14} color="hsl(var(--destructive))" style={{ cursor: "pointer" }} onClick={() => removeDriveFile(f.id)} />
                </div>
              ))}
            </div>
          </div>

          {/* Settings Card */}
          <div style={{
            background: "hsl(var(--card) / 0.7)",
            backdropFilter: "blur(12px)",
            borderRadius: "16px",
            padding: "24px",
            border: `1px solid hsl(var(--border) / 0.5)`,
            color: textColor
          }}>
            <h3 style={{ fontSize: "16px", fontWeight: "700", marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
              <Settings size={18} color="hsl(var(--secondary))" /> Quiz Settings
            </h3>
            
            <div style={{ marginBottom: "20px" }}>
              <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "8px opacity: 0.8" }}>Difficulty Level</label>
              <div style={{ display: "flex", gap: "6px" }}>
                {["Easy", "Medium", "Hard"].map(lv => (
                  <button
                    key={lv}
                    onClick={() => setDifficulty(lv)}
                    style={{
                      flex: 1,
                      padding: "8px",
                      borderRadius: "8px",
                      fontSize: "12px",
                      fontWeight: "600",
                      cursor: "pointer",
                      border: difficulty === lv ? "2px solid hsl(var(--secondary))" : `1px solid hsl(var(--border) / 0.5)`,
                      background: difficulty === lv ? "hsl(var(--secondary) / 0.1)" : "transparent",
                      color: difficulty === lv ? "hsl(var(--secondary))" : textColor,
                      transition: "all 0.2s"
                    }}
                  >
                    {lv}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ marginBottom: "24px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                <label style={{ fontSize: "13px", fontWeight: "600", opacity: 0.8 }}>Questions</label>
                <span style={{ fontSize: "13px", fontWeight: "700", color: "hsl(var(--secondary))" }}>{questionCount}</span>
              </div>
              <input 
                type="range" 
                min="5" 
                max="15" 
                step="1"
                value={questionCount}
                onChange={(e) => setQuestionCount(parseInt(e.target.value))}
                style={{ width: "100%", accentColor: "hsl(var(--secondary))", cursor: "pointer" }}
              />
            </div>

            <button 
              onClick={generateQuiz}
              disabled={isGenerating || (selectedLocalFiles.length === 0 && selectedDriveFiles.length === 0)}
              style={{
                width: "100%",
                padding: "14px",
                background: isGenerating ? "hsl(var(--muted) / 0.5)" : "linear-gradient(135deg, hsl(var(--primary)), hsl(var(--secondary)))",
                color: "hsl(var(--primary-foreground))",
                border: "none",
                borderRadius: "12px",
                fontSize: "15px",
                fontWeight: "700",
                cursor: (isGenerating || (selectedLocalFiles.length === 0 && selectedDriveFiles.length === 0)) ? "not-allowed" : "pointer",
                transition: "all 0.2s",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "10px",
                boxShadow: "0 4px 15px rgba(0,0,0,0.1)"
              }}
            >
              {isGenerating ? <Loader2 size={18} className="spin-animation" style={{ animation: "spin 1s linear infinite" }} /> : "✨ Generate Advanced Quiz"}
            </button>
          </div>
        </div>

        {/* Right Column: Quiz Display */}
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          <PracticeQuiz dynamicQuestions={dynamicQuiz} />
          <QuickRevisionNotes />
        </div>
      </div>

      {/* --- NEW: Premium AI Loading Overlay --- */}
      <AnimatePresence>
        {isGenerating && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              zIndex: 9999,
              background: "hsl(var(--background) / 0.7)",
              backdropFilter: "blur(12px)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              padding: "20px",
              textAlign: "center"
            }}
          >
            <motion.div
              animate={{ 
                scale: [1, 1.1, 1],
                rotate: [0, 5, -5, 0]
              }}
              transition={{ 
                duration: 4, 
                repeat: Infinity,
                ease: "easeInOut"
              }}
              style={{
                width: "120px",
                height: "120px",
                background: "linear-gradient(135deg, hsl(var(--primary)), hsl(var(--secondary)))",
                borderRadius: "30%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                position: "relative",
                boxShadow: "0 0 50px hsl(var(--primary) / 0.4)",
                marginBottom: "40px"
              }}
            >
              <div style={{
                position: "absolute",
                top: -20,
                right: -20,
                color: "hsl(var(--secondary))"
              }}>
                <motion.div animate={{ y: [0, -10, 0], opacity: [0, 1, 0] }} transition={{ duration: 2, repeat: Infinity }}>
                  <Sparkles size={32} />
                </motion.div>
              </div>
              
              <Brain size={60} color="white" />
              
              {/* Particle orbit */}
              {[...Array(6)].map((_, i) => (
                <motion.div
                  key={i}
                  animate={{ rotate: 360 }}
                  transition={{ duration: 3 + i, repeat: Infinity, ease: "linear" }}
                  style={{
                    position: "absolute",
                    width: "140px",
                    height: "140px",
                    border: "1px solid hsl(var(--border) / 0.2)",
                    borderRadius: "50%"
                  }}
                >
                  <div style={{
                    width: "6px",
                    height: "6px",
                    background: i % 2 === 0 ? "hsl(var(--primary))" : "hsl(var(--secondary))",
                    borderRadius: "50%",
                    position: "absolute",
                    top: "50%",
                    left: -3
                  }} />
                </motion.div>
              ))}
            </motion.div>

            <motion.div
              key={statusIndex}
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -20, opacity: 0 }}
              style={{ marginBottom: "10px" }}
            >
              <h2 style={{ fontSize: "28px", fontWeight: "800", color: textColor, margin: 0 }}>
                {statuses[statusIndex]}
              </h2>
            </motion.div>
            
            <p style={{ color: subColor, fontSize: "16px", fontWeight: "500", maxWidth: "400px" }}>
              Our AI is processing your course materials to create a tailored mastery challenge just for you.
            </p>

            <div style={{ marginTop: "40px", display: "flex", gap: "10px" }}>
              <Cpu size={20} color="hsl(var(--primary))" className="spin-animation" style={{ animation: "spin 3s linear infinite" }} />
              <span style={{ fontSize: "14px", fontWeight: "700", opacity: 0.6, letterSpacing: "2px", textTransform: "uppercase" }}>
                Quantum Synthesis in Progress
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Revision;
