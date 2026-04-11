import React, { useEffect, useState } from "react";
import { fetchCourses, fetchAssignments, fetchAnnouncements } from "../../services/backendApi";
import { useAppContext } from "../../context/AppContext";
import { CheckCircle, Book, Clock, ExternalLink, Calendar, Paperclip, AlertTriangle, Brain, Settings, X, Info, HelpCircle, MessageSquare, Sparkles, Loader2, Target } from "lucide-react";
import PracticeQuiz from "./PracticeQuiz";
import RevisionQA from "./RevisionQA";
import { generateAdvancedQuiz } from "../../services/backendApi";
import { getAcademicYearBounds } from "../../lib/dateUtils";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";

const getDueStatus = (dueDate: any) => {
  if (!dueDate || !dueDate.year || !dueDate.month || !dueDate.day) return { text: "No Due Date", color: "gray" };
  
  const today = new Date();
  const due = new Date(dueDate.year, dueDate.month - 1, dueDate.day, 23, 59, 59);
  const diffTime = due.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays < 0) return { text: "Overdue", color: "red" };
  if (diffDays === 0) return { text: "Due Today", color: "orange" };
  if (diffDays <= 3) return { text: "Due Soon", color: "orange" };
  return { text: "Upcoming", color: "blue" };
};

const Assignments = () => {
  const { 
    theme,
    classroomCourses,
    classroomAssignments,
    classroomAnnouncements,
    isClassroomLoading,
    syncClassroomData,
    setCurrentPage,
    setRevisionContext,
    pinnedCourseIds,
    togglePinnedCourse,
    activeClassroomCourses
  } = useAppContext();

  const [coursesMap, setCoursesMap] = useState<Record<string, string>>({});
  const [assignmentsByCourse, setAssignmentsByCourse] = useState<Record<string, any[]>>({});
  const [documentsByCourse, setDocumentsByCourse] = useState<Record<string, any[]>>({});
  const [activeTab, setActiveTab] = useState<"assignments" | "documents">("assignments");
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  
  // Floating Tool Overlay States
  const [activeOverlayId, setActiveOverlayId] = useState<string | null>(null);
  const [showQA, setShowQA] = useState(false);
  const [showQuiz, setShowQuiz] = useState(false);
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false);
  const [quizProgress, setQuizProgress] = useState(0);
  const [quickQuizData, setQuickQuizData] = useState<any[] | null>(null);

  // Initial sync
  useEffect(() => {
    syncClassroomData();
  }, []);

  // Process data from context whenever it changes
  useEffect(() => {
    if (classroomCourses.length > 0) {
      const cMap: Record<string, string> = {};
      classroomCourses.forEach((c: any) => { cMap[c.id] = c.name; });
      setCoursesMap(cMap);

      const groupedAssign: Record<string, any[]> = {};
      const groupedDocs: Record<string, any[]> = {};
      const { startDate, endDate } = getAcademicYearBounds();

      activeClassroomCourses.forEach(course => {
        const isPinned = pinnedCourseIds.includes(course.id);
        const assign = classroomAssignments[course.id] || [];
        const ann = classroomAnnouncements[course.id] || [];
        
        // Filter assignments: Include ALL if pinned, otherwise apply academic year
        const getRelevantItems = (items: any[]) => {
          if (isPinned) return items;
          return items.filter(a => {
            if (!a.creationTime) return true;
            const posted = new Date(a.creationTime);
            return posted >= startDate && posted <= endDate;
          });
        };

        const relevantAssign = getRelevantItems(assign);
        const relevantAnn = getRelevantItems(ann);

        if (relevantAssign.length > 0) {
          groupedAssign[course.id] = relevantAssign;
        }
        
        const allFiles: any[] = [];
        relevantAssign.forEach(a => { if (a.files) allFiles.push(...a.files); });
        relevantAnn.forEach(a => { if (a.files) allFiles.push(...a.files); });

        if (allFiles.length > 0) {
          const uniqueFiles = Array.from(new Map(allFiles.map(f => [f.url, f])).values());
          groupedDocs[course.id] = uniqueFiles;
        }
      });
      
      setAssignmentsByCourse(groupedAssign);
      setDocumentsByCourse(groupedDocs);
    }
  }, [activeClassroomCourses, classroomAssignments, classroomAnnouncements, pinnedCourseIds]);

  const handleOpenQA = (courseId: string) => {
    setActiveOverlayId(courseId);
    setShowQA(true);
  };

  const handleOpenQuickQuiz = async (courseId: string) => {
    const files = documentsByCourse[courseId] || [];
    if (files.length === 0) {
      toast.error("No documents found to generate a quiz.");
      return;
    }

    setActiveOverlayId(courseId);
    setQuickQuizData(null);
    setIsGeneratingQuiz(true);
    setQuizProgress(0);
    setShowQuiz(true);

    // Progress simulation
    const progInt = setInterval(() => {
      setQuizProgress(prev => {
        if (prev >= 98) return prev;
        return prev + (prev < 40 ? 5 : prev < 80 ? 2 : 0.5);
      });
    }, 400);

    try {
      const fileIds = files.map((f: any) => {
        let id = f.id;
        if (!id && f.url?.includes("drive.google.com")) {
          const match = f.url.match(/\/d\/([^\/]+)/) || f.url.match(/id=([^&]+)/);
          if (match) id = match[1];
        }
        return id;
      }).filter(Boolean);

      const result = await generateAdvancedQuiz({
        fileIds,
        difficulty: "Medium",
        count: 10
      });

      clearInterval(progInt);
      setQuizProgress(100);

      if (result && Array.isArray(result) && result.length > 0) {
        setQuickQuizData(result);
      } else {
        toast.error("Failed to generate quiz. Try again later.");
        setShowQuiz(false);
      }
    } catch (err) {
      clearInterval(progInt);
      console.error("Quick quiz error:", err);
      toast.error("Generation failed.");
      setShowQuiz(false);
    } finally {
      setIsGeneratingQuiz(false);
    }
  };

  const loading = isClassroomLoading && Object.keys(assignmentsByCourse).length === 0;

  const textColor = "var(--foreground)";
  const subColor = "var(--muted-foreground)";
  const activeCourseIds = activeTab === "assignments" 
    ? Object.keys(assignmentsByCourse) 
    : Object.keys(documentsByCourse);

  const filteredCourses = activeClassroomCourses.filter(course => activeCourseIds.includes(course.id));

  return (
    <div style={{ padding: "20px", maxWidth: "1200px", margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "center", marginBottom: "30px", gap: "30px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px", cursor: "pointer" }} onClick={() => setActiveTab("assignments")}>
          <Book size={32} color={activeTab === "assignments" ? "var(--primary)" : subColor} style={{ transition: "all 0.2s" }} />
          <h2 style={{ 
            fontSize: "28px", 
            fontWeight: activeTab === "assignments" ? "800" : "600", 
            color: activeTab === "assignments" ? "var(--primary)" : subColor, 
            margin: 0,
            opacity: activeTab === "assignments" ? 1 : 0.7,
            transition: "all 0.2s"
          }}>
            Classroom Assignments
          </h2>
        </div>
        
        <h2 
          onClick={() => setActiveTab("documents")}
          style={{ 
            fontSize: "28px", 
            fontWeight: activeTab === "documents" ? "800" : "600", 
            color: activeTab === "documents" ? "var(--primary)" : subColor, 
            margin: 0,
            cursor: "pointer",
            opacity: activeTab === "documents" ? 1 : 0.7,
            transition: "all 0.2s"
          }}>
          Documents
        </h2>

      </div>

      <div 
        title="Only showing subjects from your Academic Workspace (Current Year + Pinned Courses). Quick Tip: You can pin more legacy courses in your Profile settings."
        style={{ 
          marginBottom: "20px",
          width: "24px",
          height: "24px",
          borderRadius: "50%",
          background: "color-mix(in srgb, var(--primary), transparent 96%)", 
          color: "var(--primary)", 
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "help",
          border: "1px solid color-mix(in srgb, var(--primary), transparent 90%)",
          transition: "all 0.2s"
        }}
        onMouseEnter={e => {
          e.currentTarget.style.background = "var(--primary)";
          e.currentTarget.style.color = "white";
        }}
        onMouseLeave={e => {
          e.currentTarget.style.background = "color-mix(in srgb, var(--primary), transparent 96%)";
          e.currentTarget.style.color = "var(--primary)";
        }}
      >
        <HelpCircle size={14} />
      </div>

      {/* Course Navigation Bar - Only shows courses with content */}
      {!loading && filteredCourses.length > 0 && (
        <div style={{ 
          display: "flex", 
          gap: "10px", 
          marginBottom: "30px", 
          overflowX: "auto", 
          paddingBottom: "10px",
          scrollbarWidth: "none",
          msOverflowStyle: "none"
        }}>
          <button
            onClick={() => setSelectedCourseId(null)}
            style={{
              padding: "10px 20px",
              background: !selectedCourseId ? "var(--primary)" : "color-mix(in srgb, var(--card), transparent 20%)",
              color: !selectedCourseId ? "white" : "var(--foreground)",
              border: "1px solid color-mix(in srgb, var(--border), transparent 50%)",
              borderRadius: "12px",
              fontSize: "14px",
              fontWeight: "700",
              cursor: "pointer",
              whiteSpace: "nowrap",
              transition: "all 0.4s cubic-bezier(0.4, 0, 0.2, 1)",
              boxShadow: !selectedCourseId ? "0 4px 15px rgba(0,0,0,0.2)" : "none",
              display: "flex",
              alignItems: "center",
              gap: "8px"
            }}
          >
            <Sparkles size={14} /> All Subjects
          </button>
          
          {filteredCourses.map(course => (
            <button
              key={course.id}
              onClick={() => setSelectedCourseId(course.id)}
              style={{
                padding: "10px 20px",
                background: selectedCourseId === course.id ? "var(--primary)" : "color-mix(in srgb, var(--card), transparent 20%)",
                color: selectedCourseId === course.id ? "white" : "var(--foreground)",
                border: "1px solid color-mix(in srgb, var(--border), transparent 50%)",
                borderRadius: "12px",
                fontSize: "14px",
                fontWeight: "700",
                cursor: "pointer",
                whiteSpace: "nowrap",
                transition: "all 0.4s cubic-bezier(0.4, 0, 0.2, 1)",
                boxShadow: selectedCourseId === course.id ? "0 4px 15px rgba(0,0,0,0.2)" : "none",
                display: "flex",
                alignItems: "center",
                gap: "8px"
              }}
            >
              <div style={{ 
                width: "8px", 
                height: "8px", 
                borderRadius: "50%", 
                background: selectedCourseId === course.id ? "white" : "var(--primary)",
              }} />
              {course.name}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div style={{ padding: "60px", textAlign: "center", color: subColor, display: "flex", flexDirection: "column", alignItems: "center", gap: "16px" }}>
          <div className="spin-animation" style={{ animation: "spin 1s linear infinite" }}><Clock size={32} color="var(--primary)" /></div>
          <p style={{ fontSize: "16px", fontWeight: "500" }}>Syncing your classroom data...</p>
        </div>
      ) : (activeTab === "assignments" && Object.keys(assignmentsByCourse).length > 0) || (activeTab === "documents" && Object.keys(documentsByCourse).length > 0) ? (
        <div style={{ display: "flex", flexDirection: "column", gap: "60px" }}>
          {activeTab === "assignments" && Object.entries(assignmentsByCourse)
            .filter(([courseId]) => !selectedCourseId || courseId === selectedCourseId)
            .map(([courseId, assignments]) => (
            <div key={courseId} style={{ animation: "fadeIn 0.5s ease-out" }}>
              <div style={{
                background: "linear-gradient(135deg, color-mix(in srgb, var(--primary), transparent 90%), color-mix(in srgb, var(--secondary), transparent 90%))",
                padding: "15px 20px",
                borderRadius: "12px",
                marginBottom: "20px",
                borderLeft: "4px solid var(--primary)",
                display: "inline-block"
              }}>
                <h3 style={{ margin: 0, fontSize: "18px", fontWeight: "700", color: textColor }}>
                  {coursesMap[courseId] || "Unknown Course"}
                </h3>
              </div>
              
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: "20px" }}>
                {assignments.map((assignment, idx) => {
                  const status = getDueStatus(assignment.dueDate);
                  let statusBg = "color-mix(in srgb, var(--muted), transparent 80%)";
                  let statusColor = "var(--muted-foreground)";
                  if (status.color === "red") { statusBg = "color-mix(in srgb, var(--destructive), transparent 85%)"; statusColor = "var(--destructive)"; }
                  else if (status.color === "orange") { statusBg = "color-mix(in srgb, var(--secondary), transparent 85%)"; statusColor = "var(--secondary)"; }
                  else if (status.color === "blue") { statusBg = "color-mix(in srgb, var(--primary), transparent 85%)"; statusColor = "var(--primary)"; }

                  return (
                    <div key={idx} style={{
                      background: "color-mix(in srgb, var(--card), transparent 30%)",
                      backdropFilter: "blur(12px)",
                      borderRadius: "16px",
                      padding: "24px",
                      border: `1px solid color-mix(in srgb, var(--border), transparent 50%)`,
                      boxShadow: "0 4px 20px rgba(0,0,0,0.1)",
                      display: "flex",
                      flexDirection: "column",
                      gap: "16px",
                      transition: "transform 0.2s, box-shadow 0.2s",
                      cursor: "default"
                    }}
                    onMouseEnter={e => {
                      e.currentTarget.style.transform = "translateY(-4px)";
                      e.currentTarget.style.boxShadow = "0 10px 30px rgba(0,0,0,0.2)";
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.transform = "translateY(0)";
                      e.currentTarget.style.boxShadow = "0 4px 20px rgba(0,0,0,0.1)";
                    }}
                    >
                      <div>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "10px", marginBottom: "8px" }}>
                          <h4 style={{ margin: 0, fontSize: "16px", fontWeight: "700", color: textColor, lineHeight: "1.4" }}>
                            {assignment.title}
                          </h4>
                          <span style={{
                            background: statusBg,
                            color: statusColor,
                            padding: "4px 10px",
                            borderRadius: "20px",
                            fontSize: "12px",
                            fontWeight: "700",
                            whiteSpace: "nowrap",
                            display: "flex",
                            alignItems: "center",
                            gap: "4px"
                          }}>
                            {status.color === "red" ? <AlertTriangle size={12} /> : <Calendar size={12} />}
                            {status.text}
                          </span>
                        </div>
                        {assignment.dueDate && (
                          <p style={{ margin: 0, fontSize: "12px", color: subColor, fontWeight: "500" }}>
                            Due: {assignment.dueDate.year}-{String(assignment.dueDate.month).padStart(2,'0')}-{String(assignment.dueDate.day).padStart(2,'0')}
                          </p>
                        )}
                      </div>

                      {assignment.description && (
                        <div style={{
                          fontSize: "13px",
                          color: textColor,
                          lineHeight: "1.6",
                          display: "-webkit-box",
                          WebkitLineClamp: 3,
                          WebkitBoxOrient: "vertical",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          background: "color-mix(in srgb, var(--muted), transparent 85%)",
                          padding: "12px",
                          borderRadius: "8px",
                          borderLeft: "3px solid color-mix(in srgb, var(--border), transparent 50%)"
                        }}>
                          {assignment.description}
                        </div>
                      )}

                      {assignment.files && assignment.files.length > 0 && (
                        <div style={{ marginTop: "auto", paddingTop: "10px", borderTop: `1px solid color-mix(in srgb, var(--border), transparent 70%)` }}>
                          <p style={{ margin: "0 0 10px 0", fontSize: "12px", fontWeight: "600", color: subColor }}>Attachments</p>
                          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                            {assignment.files.map((f: any, i: number) => (
                              <a key={i} href={f.url} target="_blank" rel="noopener noreferrer" style={{
                                textDecoration: "none",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "6px",
                                background: "color-mix(in srgb, var(--primary), transparent 90%)",
                                color: "var(--primary)",
                                padding: "6px 12px",
                                borderRadius: "20px",
                                fontSize: "12px",
                                fontWeight: "600",
                                transition: "all 0.2s"
                              }}
                              onMouseEnter={e => e.currentTarget.style.background = "color-mix(in srgb, var(--primary), transparent 80%)"}
                              onMouseLeave={e => e.currentTarget.style.background = "color-mix(in srgb, var(--primary), transparent 90%)"}
                              >
                                <Paperclip size={12} />
                                <span style={{ maxWidth: "150px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                  {f.name}
                                </span>
                                <ExternalLink size={12} style={{ opacity: 0.7 }} />
                              </a>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

          {activeTab === "documents" && Object.entries(documentsByCourse)
            .filter(([courseId]) => !selectedCourseId || courseId === selectedCourseId)
            .map(([courseId, allFiles]) => {
            return (
              <div key={courseId} style={{ animation: "fadeIn 0.5s ease-out", marginBottom: "10px" }}>
                <div style={{
                  background: "linear-gradient(135deg, color-mix(in srgb, var(--primary), transparent 90%), color-mix(in srgb, var(--secondary), transparent 90%))",
                  padding: "15px 20px",
                  borderRadius: "12px",
                  marginBottom: "20px",
                  borderLeft: "4px solid var(--primary)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "10px"
                }}>
                  <h3 style={{ margin: 0, fontSize: "18px", fontWeight: "700", color: textColor }}>
                    {coursesMap[courseId] || "Unknown Course"}
                  </h3>
                  <div style={{ display: "flex", gap: "10px" }}>
                    <button 
                      onClick={() => handleOpenQuickQuiz(courseId)}
                      style={{
                        padding: "6px 14px",
                        background: "color-mix(in srgb, var(--primary), transparent 85%)",
                        border: "1px solid color-mix(in srgb, var(--primary), transparent 60%)",
                        borderRadius: "10px",
                        color: "var(--primary)",
                        fontSize: "12px",
                        fontWeight: "800",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        transition: "all 0.2s"
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = "var(--primary)"}
                      onMouseLeave={e => e.currentTarget.style.background = "color-mix(in srgb, var(--primary), transparent 85%)"}
                    >
                      <Sparkles size={14} /> Quick Quiz
                    </button>
                    <button 
                      onClick={() => handleOpenQA(courseId)}
                      style={{
                        padding: "6px 14px",
                        background: "color-mix(in srgb, var(--secondary), transparent 85%)",
                        border: "1px solid color-mix(in srgb, var(--secondary), transparent 60%)",
                        borderRadius: "10px",
                        color: "var(--secondary)",
                        fontSize: "12px",
                        fontWeight: "800",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        transition: "all 0.2s"
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = "var(--secondary)"}
                      onMouseLeave={e => e.currentTarget.style.background = "color-mix(in srgb, var(--secondary), transparent 85%)"}
                    >
                      <MessageSquare size={14} /> Ask AI
                    </button>
                    <button 
                      onClick={() => {
                        setRevisionContext({ courseId, courseName: coursesMap[courseId] || "Course" });
                        setCurrentPage("revision");
                        toast.success(`Opening Dedicated Revision Hub!`);
                      }}
                      style={{
                        padding: "6px 14px",
                        background: "transparent",
                        border: `1px solid color-mix(in srgb, var(--border), transparent 50%)`,
                        borderRadius: "10px",
                        color: subColor,
                        fontSize: "12px",
                        fontWeight: "700",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: "8px"
                      }}
                    >
                      <Target size={14} /> Full Hub
                    </button>
                  </div>
                </div>
                
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "16px" }}>
                  {allFiles.map((f: any, i: number) => (
                    <a key={i} href={f.url} target="_blank" rel="noopener noreferrer" style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "12px",
                      background: "color-mix(in srgb, var(--card), transparent 30%)",
                      padding: "16px",
                      borderRadius: "12px",
                      border: `1px solid color-mix(in srgb, var(--border), transparent 50%)`,
                      textDecoration: "none",
                      color: textColor,
                      transition: "transform 0.2s, box-shadow 0.2s"
                    }}
                    onMouseEnter={e => {
                      e.currentTarget.style.transform = "translateY(-2px)";
                      e.currentTarget.style.boxShadow = "0 8px 25px rgba(0,0,0,0.1)";
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.transform = "translateY(0)";
                      e.currentTarget.style.boxShadow = "none";
                    }}
                    >
                      <div style={{ background: "color-mix(in srgb, var(--primary), transparent 80%)", color: "var(--primary)", padding: "10px", borderRadius: "10px" }}>
                        <Paperclip size={20} />
                      </div>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <p style={{ margin: 0, fontSize: "14px", fontWeight: "600", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{f.name}</p>
                      </div>
                      <ExternalLink size={16} color="var(--muted-foreground)" />
                    </a>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div style={{ 
          background: "color-mix(in srgb, var(--card), transparent 60%)",
          borderRadius: "20px", 
          padding: "60px 20px", 
          textAlign: "center",
          border: `1px dashed color-mix(in srgb, var(--border), transparent 50%)`,
          animation: "fadeIn 0.5s ease-out"
        }}>
          <CheckCircle size={48} color={activeTab === "assignments" ? "var(--secondary)" : "var(--primary)"} style={{ marginBottom: "16px", opacity: 0.8 }} />
          <h3 style={{ margin: "0 0 8px 0", fontSize: "20px", color: textColor }}>
            {activeTab === "assignments" ? "Caught up on Coursework!" : "No Documents Found"}
          </h3>
          <p style={{ margin: 0, color: subColor, fontSize: "15px" }}>
            {activeTab === "assignments" 
              ? "No pending assignments found from any of your active Google Classroom courses."
              : "We couldn't find any attached documents or materials across your courses."}
          </p>
        </div>
      )}

      {/* Floating Tool Overlays */}
      <AnimatePresence>
        {showQA && activeOverlayId && (
          <RevisionQA 
            files={[]}
            fileIds={(documentsByCourse[activeOverlayId] || []).map((f: any) => {
              let id = f.id;
              if (!id && f.url?.includes("drive.google.com")) {
                const match = f.url.match(/\/d\/([^\/]+)/) || f.url.match(/id=([^&]+)/);
                if (match) id = match[1];
              }
              return id;
            }).filter(Boolean)}
            isOpen={showQA}
            onClose={() => setShowQA(false)}
            activeSessionId={`assignments_qa_${activeOverlayId}`}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showQuiz && activeOverlayId && (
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
              onClick={() => setShowQuiz(false)}
              style={{
                position: "absolute",
                top: 0, left: 0, right: 0, bottom: 0,
                background: "rgba(0,0,0,0.7)",
                backdropFilter: "blur(10px)"
              }}
            />
            
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 30 }}
              style={{
                width: "100%",
                maxWidth: "900px",
                height: "85vh",
                maxHeight: "800px",
                background: "var(--background)",
                borderRadius: "32px",
                boxShadow: "0 40px 100px rgba(0,0,0,0.6)",
                border: `1px solid color-mix(in srgb, var(--border), transparent 50%)`,
                display: "flex",
                flexDirection: "column",
                overflow: "hidden",
                position: "relative",
                zIndex: 1
              }}
            >
              {/* Header */}
              <div style={{
                padding: "20px 30px",
                background: "linear-gradient(135deg, var(--primary), var(--secondary))",
                color: "white",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between"
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                  <Sparkles size={24} />
                  <div>
                    <h3 style={{ margin: 0, fontSize: "18px", fontWeight: "800" }}>Quick AI Quiz</h3>
                    <p style={{ margin: 0, fontSize: "12px", opacity: 0.8 }}>{coursesMap[activeOverlayId]}</p>
                  </div>
                </div>
                <button 
                  onClick={() => setShowQuiz(false)}
                  style={{ background: "rgba(255,255,255,0.2)", border: "none", color: "white", padding: "8px", borderRadius: "10px", cursor: "pointer" }}
                >
                  <X size={20} />
                </button>
              </div>

              {/* Content */}
              <div style={{ flex: 1, overflowY: "auto", position: "relative" }}>
                {isGeneratingQuiz ? (
                  <div style={{ height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "24px", padding: "40px" }}>
                    <div style={{
                      width: "100px",
                      height: "100px",
                      background: "linear-gradient(135deg, var(--primary), var(--secondary))",
                      borderRadius: "30%",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      boxShadow: "0 0 40px color-mix(in srgb, var(--primary), transparent 70%)",
                      position: "relative"
                    }}>
                      <Brain size={50} color="white" className="spin-animation" style={{ animation: "spin 5s linear infinite" }} />
                      <motion.div 
                        animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.6, 0.3] }}
                        transition={{ duration: 2, repeat: Infinity }}
                        style={{ position: "absolute", inset: "-10px", border: "2px solid var(--primary)", borderRadius: "35%" }}
                      />
                    </div>
                    <div style={{ textAlign: "center", width: "100%", maxWidth: "400px" }}>
                      <h4 style={{ fontSize: "22px", fontWeight: "900", margin: "0 0 12px 0", letterSpacing: "-0.5px" }}>Synthesizing Knowledge...</h4>
                      
                      {/* Real Progress Bar */}
                      <div style={{
                        width: "100%",
                        height: "8px",
                        background: "color-mix(in srgb, var(--border), transparent 80%)",
                        borderRadius: "4px",
                        overflow: "hidden",
                        marginBottom: "16px",
                        border: `1px solid color-mix(in srgb, var(--border), transparent 50%)`
                      }}>
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: `${quizProgress}%` }}
                          style={{
                            height: "100%",
                            background: "linear-gradient(90deg, var(--primary), var(--secondary))",
                            boxShadow: "0 0 10px var(--primary)"
                          }}
                        />
                      </div>
                      
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", fontWeight: "700", opacity: 0.6 }}>
                        <span style={{ textTransform: "uppercase", letterSpacing: "1px" }}>AI Parsing Documents</span>
                        <span>{Math.round(quizProgress)}%</span>
                      </div>
                    </div>
                  </div>
                ) : quickQuizData ? (
                  <PracticeQuiz dynamicQuestions={quickQuizData} hideMastery={true} />
                ) : null}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Assignments;

