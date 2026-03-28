import React, { useEffect, useState } from "react";
import { fetchCourses, fetchAssignments, fetchAnnouncements } from "../../services/backendApi";
import { useAppContext } from "../../context/AppContext";
import { CheckCircle, Book, Clock, ExternalLink, Calendar, Paperclip, AlertTriangle, Brain } from "lucide-react";
import { getAcademicYearBounds } from "../../lib/dateUtils";
import { toast } from "sonner";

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
    setRevisionContext
  } = useAppContext();

  const [coursesMap, setCoursesMap] = useState<Record<string, string>>({});
  const [assignmentsByCourse, setAssignmentsByCourse] = useState<Record<string, any[]>>({});
  const [documentsByCourse, setDocumentsByCourse] = useState<Record<string, any[]>>({});
  const [activeTab, setActiveTab] = useState<"assignments" | "documents">("assignments");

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

      classroomCourses.forEach(course => {
        const assign = classroomAssignments[course.id] || [];
        const ann = classroomAnnouncements[course.id] || [];
        
        // Filter assignments by academic year parameters
        if (assign.length > 0) {
          const currentYearAssignments = assign.filter((a: any) => {
            if (!a.creationTime) return true;
            const posted = new Date(a.creationTime);
            return posted >= startDate && posted <= endDate;
          });

          if (currentYearAssignments.length > 0) {
            groupedAssign[course.id] = currentYearAssignments;
          }
        }
        
        // Extract all documents
        const allFiles: any[] = [];
        assign.forEach((a: any) => {
          if (a.files && Array.isArray(a.files)) allFiles.push(...a.files);
        });
        ann.forEach((a: any) => {
          if (a.files && Array.isArray(a.files)) allFiles.push(...a.files);
        });

        const validFiles = allFiles.filter(f => f && f.url);
        if (validFiles.length > 0) {
          const uniqueFiles = Array.from(new Map(validFiles.map(f => [f.url, f])).values());
          groupedDocs[course.id] = uniqueFiles;
        }
      });
      
      setAssignmentsByCourse(groupedAssign);
      setDocumentsByCourse(groupedDocs);
    }
  }, [classroomCourses, classroomAssignments, classroomAnnouncements]);

  const loading = isClassroomLoading && Object.keys(assignmentsByCourse).length === 0;

  const textColor = "hsl(var(--foreground))";
  const subColor = "hsl(var(--muted-foreground))";
  return (
    <div style={{ padding: "20px", maxWidth: "1200px", margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "center", marginBottom: "30px", gap: "30px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px", cursor: "pointer" }} onClick={() => setActiveTab("assignments")}>
          <Book size={32} color={activeTab === "assignments" ? "hsl(var(--primary))" : subColor} style={{ transition: "all 0.2s" }} />
          <h2 style={{ 
            fontSize: "28px", 
            fontWeight: activeTab === "assignments" ? "800" : "600", 
            color: activeTab === "assignments" ? "hsl(var(--primary))" : subColor, 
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
            color: activeTab === "documents" ? "hsl(var(--primary))" : subColor, 
            margin: 0,
            cursor: "pointer",
            opacity: activeTab === "documents" ? 1 : 0.7,
            transition: "all 0.2s"
          }}>
          Documents
        </h2>
      </div>

      {loading ? (
        <div style={{ padding: "60px", textAlign: "center", color: subColor, display: "flex", flexDirection: "column", alignItems: "center", gap: "16px" }}>
          <div className="spin-animation" style={{ animation: "spin 1s linear infinite" }}><Clock size={32} color="hsl(var(--primary))" /></div>
          <p style={{ fontSize: "16px", fontWeight: "500" }}>Syncing your classroom data...</p>
        </div>
      ) : (activeTab === "assignments" && Object.keys(assignmentsByCourse).length > 0) || (activeTab === "documents" && Object.keys(documentsByCourse).length > 0) ? (
        <div style={{ display: "flex", flexDirection: "column", gap: "40px" }}>
          {activeTab === "assignments" && Object.entries(assignmentsByCourse).map(([courseId, assignments]) => (
            <div key={courseId} style={{ animation: "fadeIn 0.5s ease-out" }}>
              <div style={{
                background: "linear-gradient(135deg, hsl(var(--primary) / 0.1), hsl(var(--secondary) / 0.1))",
                padding: "15px 20px",
                borderRadius: "12px",
                marginBottom: "20px",
                borderLeft: "4px solid hsl(var(--primary))",
                display: "inline-block"
              }}>
                <h3 style={{ margin: 0, fontSize: "18px", fontWeight: "700", color: textColor }}>
                  {coursesMap[courseId] || "Unknown Course"}
                </h3>
              </div>
              
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: "20px" }}>
                {assignments.map((assignment, idx) => {
                  const status = getDueStatus(assignment.dueDate);
                  let statusBg = "hsl(var(--muted) / 0.2)";
                  let statusColor = "hsl(var(--muted-foreground))";
                  if (status.color === "red") { statusBg = "hsl(var(--destructive) / 0.15)"; statusColor = "hsl(var(--destructive))"; }
                  else if (status.color === "orange") { statusBg = "hsl(var(--secondary) / 0.15)"; statusColor = "hsl(var(--secondary))"; }
                  else if (status.color === "blue") { statusBg = "hsl(var(--primary) / 0.15)"; statusColor = "hsl(var(--primary))"; }

                  return (
                    <div key={idx} style={{
                      background: "hsl(var(--card) / 0.7)",
                      backdropFilter: "blur(12px)",
                      borderRadius: "16px",
                      padding: "24px",
                      border: `1px solid hsl(var(--border) / 0.5)`,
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
                          background: "hsl(var(--muted) / 0.15)",
                          padding: "12px",
                          borderRadius: "8px",
                          borderLeft: "3px solid hsl(var(--border) / 0.5)"
                        }}>
                          {assignment.description}
                        </div>
                      )}

                      {assignment.files && assignment.files.length > 0 && (
                        <div style={{ marginTop: "auto", paddingTop: "10px", borderTop: `1px solid hsl(var(--border) / 0.3)` }}>
                          <p style={{ margin: "0 0 10px 0", fontSize: "12px", fontWeight: "600", color: subColor }}>Attachments</p>
                          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                            {assignment.files.map((f: any, i: number) => (
                              <a key={i} href={f.url} target="_blank" rel="noopener noreferrer" style={{
                                textDecoration: "none",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "6px",
                                background: "hsl(var(--primary) / 0.1)",
                                color: "hsl(var(--primary))",
                                padding: "6px 12px",
                                borderRadius: "20px",
                                fontSize: "12px",
                                fontWeight: "600",
                                transition: "all 0.2s"
                              }}
                              onMouseEnter={e => e.currentTarget.style.background = "hsl(var(--primary) / 0.2)"}
                              onMouseLeave={e => e.currentTarget.style.background = "hsl(var(--primary) / 0.1)"}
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

          {activeTab === "documents" && Object.entries(documentsByCourse).map(([courseId, allFiles]) => {
            return (
              <div key={courseId} style={{ animation: "fadeIn 0.5s ease-out", marginBottom: "10px" }}>
                <div style={{
                  background: "linear-gradient(135deg, hsl(var(--primary) / 0.1), hsl(var(--secondary) / 0.1))",
                  padding: "15px 20px",
                  borderRadius: "12px",
                  marginBottom: "20px",
                  borderLeft: "4px solid hsl(var(--primary))",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "10px"
                }}>
                  <h3 style={{ margin: 0, fontSize: "18px", fontWeight: "700", color: textColor }}>
                    {coursesMap[courseId] || "Unknown Course"}
                  </h3>
                  <button 
                    onClick={() => {
                      setRevisionContext({ courseId, courseName: coursesMap[courseId] || "Course" });
                      setCurrentPage("revision");
                      toast.success(`Opening AI Revision for ${coursesMap[courseId]}!`);
                    }}
                    style={{
                      padding: "6px 12px",
                      background: "hsl(var(--secondary) / 0.2)",
                      border: "1px solid hsl(var(--secondary) / 0.5)",
                      borderRadius: "8px",
                      color: "hsl(var(--secondary))",
                      fontSize: "12px",
                      fontWeight: "700",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px"
                    }}
                  >
                    <Brain size={14} /> Master Quiz
                  </button>
                </div>
                
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "16px" }}>
                  {allFiles.map((f: any, i: number) => (
                    <a key={i} href={f.url} target="_blank" rel="noopener noreferrer" style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "12px",
                      background: "hsl(var(--card) / 0.7)",
                      padding: "16px",
                      borderRadius: "12px",
                      border: `1px solid hsl(var(--border) / 0.5)`,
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
                      <div style={{ background: "hsl(var(--primary) / 0.2)", color: "hsl(var(--primary))", padding: "10px", borderRadius: "10px" }}>
                        <Paperclip size={20} />
                      </div>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <p style={{ margin: 0, fontSize: "14px", fontWeight: "600", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{f.name}</p>
                      </div>
                      <ExternalLink size={16} color="hsl(var(--muted-foreground))" />
                    </a>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div style={{ 
          background: "hsl(var(--card) / 0.4)",
          borderRadius: "20px", 
          padding: "60px 20px", 
          textAlign: "center",
          border: `1px dashed hsl(var(--border) / 0.5)`,
          animation: "fadeIn 0.5s ease-out"
        }}>
          <CheckCircle size={48} color={activeTab === "assignments" ? "hsl(var(--secondary))" : "hsl(var(--primary))"} style={{ marginBottom: "16px", opacity: 0.8 }} />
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
    </div>
  );
};

export default Assignments;
