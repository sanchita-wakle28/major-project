import React, { useState, useEffect } from 'react';
import { useAppContext } from '../../context/AppContext';
import { Brain, CheckCircle, XCircle, RotateCcw, Trophy, BookOpen, Loader2, Sparkles, Clock } from 'lucide-react';
import { generateAdvancedQuiz } from '../../services/backendApi';
import { toast } from 'sonner';

export interface QuizQuestion {
  question: string;
  options: string[];
  correct: number;
}

const SAMPLE_QUIZZES: { topic: string; questions: QuizQuestion[] }[] = [
  {
    topic: 'General Knowledge',
    questions: [
      {
        question: 'What does OOP stand for?',
        options: ['Object Oriented Programming', 'Open Object Protocol', 'Optimized Output Processing', 'Object Overlap Principle'],
        correct: 0
      },
      {
        question: 'Which data structure uses LIFO?',
        options: ['Queue', 'Stack', 'Linked List', 'Array'],
        correct: 1
      },
      {
        question: 'What does HTML stand for?',
        options: ['Hyper Transfer Markup Language', 'HyperText Markup Language', 'High Text Modeling Language', 'HyperTree Machine Logic'],
        correct: 1
      },
      {
        question: 'Which sorting algorithm has average O(n log n)?',
        options: ['Bubble Sort', 'Insertion Sort', 'Merge Sort', 'Selection Sort'],
        correct: 2
      },
    ]
  },
  {
    topic: 'Mathematics',
    questions: [
      {
        question: 'What is the derivative of sin(x)?',
        options: ['-cos(x)', 'cos(x)', 'tan(x)', '-sin(x)'],
        correct: 1
      },
      {
        question: 'What is the value of π (pi) approximately?',
        options: ['3.14159', '2.71828', '1.61803', '1.41421'],
        correct: 0
      },
      {
        question: 'What is log₂(8)?',
        options: ['2', '4', '3', '6'],
        correct: 2
      },
      {
        question: 'What does the integral ∫ represent?',
        options: ['Differentiation', 'Area under a curve', 'Summation', 'Rate of change'],
        correct: 1
      },
    ]
  },
  {
    topic: 'Science',
    questions: [
      {
        question: 'What is the speed of light in vacuum?',
        options: ['3×10⁸ m/s', '3×10⁶ m/s', '3×10¹⁰ m/s', '3×10⁴ m/s'],
        correct: 0
      },
      {
        question: 'What is the chemical symbol for Gold?',
        options: ['Go', 'Gd', 'Au', 'Ag'],
        correct: 2
      },
      {
        question: 'Which gas is most abundant in Earth\'s atmosphere?',
        options: ['Oxygen', 'Carbon Dioxide', 'Argon', 'Nitrogen'],
        correct: 3
      },
      {
        question: 'What is Newton\'s 2nd Law?',
        options: ['F = ma', 'E = mc²', 'PV = nRT', 'F = mv²'],
        correct: 0
      },
    ]
  }
];

const PracticeQuiz = ({ 
  dynamicQuestions: externalDynamic, 
  hideMastery = false 
}: { 
  dynamicQuestions?: QuizQuestion[] | null; 
  hideMastery?: boolean;
}) => {
  const { theme, classroomCourses, classroomAssignments, classroomAnnouncements } = useAppContext();
  
  const [dynamicQuestions, setDynamicQuestions] = useState<QuizQuestion[] | null>(externalDynamic || null);
  const [savedQuizzes, setSavedQuizzes] = useState<{ topic: string; questions: QuizQuestion[] }[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [quizIndex, setQuizIndex] = useState(0);
  const [currentQ, setCurrentQ] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [answered, setAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);

  // Load saved AI quizzes on mount
  useEffect(() => {
    const saved = localStorage.getItem('ClassroomPlus_SavedQuizzes');
    if (saved) {
      try {
        setSavedQuizzes(JSON.parse(saved));
      } catch (e) { console.error("Failed to load saved quizzes", e); }
    }
  }, []);

  // Timer Effect
  useEffect(() => {
    if (dynamicQuestions && dynamicQuestions.length >= 40 && !finished && timeLeft !== null) {
      if (timeLeft <= 0) {
        setFinished(true);
        toast.error("Time's up! Master Quiz submitted.");
        return;
      }
      const timer = setInterval(() => setTimeLeft(prev => (prev !== null ? prev - 1 : null)), 1000);
      return () => clearInterval(timer);
    }
  }, [timeLeft, finished, dynamicQuestions]);

  const formatTime = (seconds: number) => {
    const min = Math.floor(seconds / 60);
    const sec = seconds % 60;
    return `${min}:${sec.toString().padStart(2, '0')}`;
  };

  // Sync with external dynamic questions and save them
  useEffect(() => {
    if (externalDynamic && externalDynamic.length > 0) {
      setDynamicQuestions(externalDynamic);
      
      // Save this new quiz to history if it's not already the first one saved
      const topic = `AI Quiz ${new Date().toLocaleDateString()} (${externalDynamic.length}Q)`;
      setSavedQuizzes(prev => {
        // Prevent duplicates of the same exact first question
        if (prev.length > 0 && prev[0].questions[0].question === externalDynamic[0].question) return prev;
        
        const updated = [{ topic, questions: externalDynamic }, ...prev].slice(0, 5); // Keep last 5
        localStorage.setItem('ClassroomPlus_SavedQuizzes', JSON.stringify(updated));
        return updated;
      });
    }
  }, [externalDynamic]);

  const resetQuiz = () => {
    setCurrentQ(0);
    setSelected(null);
    setAnswered(false);
    setScore(0);
    setFinished(false);
    setTimeLeft(null);
  };

  useEffect(() => {
    if (dynamicQuestions) {
      setQuizIndex(0);
      resetQuiz();
      if (dynamicQuestions.length >= 40) {
        setTimeLeft(3600); // 1 hour for 50Q
      }
    }
  }, [dynamicQuestions]);

  const quizzesToUse = [
    ...(dynamicQuestions && (!savedQuizzes.length || dynamicQuestions !== savedQuizzes[0].questions) 
        ? [{ topic: 'Active Session', questions: dynamicQuestions }] 
        : []),
    ...savedQuizzes,
    ...SAMPLE_QUIZZES
  ];
  const quiz = quizzesToUse[quizIndex % quizzesToUse.length];
  const question = quiz.questions[currentQ] || quiz.questions[0];
  const total = quiz.questions.length;

  const bg = "color-mix(in srgb, var(--card), transparent 20%)";
  const border = "color-mix(in srgb, var(--border), transparent 50%)";
  const textColor = "var(--foreground)";
  const subColor = "var(--muted-foreground)";

  const handleAnswer = (idx: number) => {
    if (answered) return;
    setSelected(idx);
    setAnswered(true);
    if (idx === question.correct) setScore(s => s + 1);
    // Ensure visibility of the next button
    setTimeout(() => {
      const btn = document.getElementById('quiz-next-btn');
      if (btn) btn.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 150);
  };

  const handleNext = () => {
    if (currentQ + 1 < total) {
      setCurrentQ(q => q + 1);
      setSelected(null);
      setAnswered(false);
    } else {
      setFinished(true);
    }
  };

  const getOptionStyle = (idx: number) => {
    const base: React.CSSProperties = {
      padding: '10px 14px',
      borderRadius: '10px',
      cursor: answered ? 'default' : 'pointer',
      fontSize: '13px',
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      transition: 'all 0.2s',
      fontWeight: '500',
      border: '1px solid',
    };

    if (!answered) {
      return {
        ...base,
        background: "color-mix(in srgb, var(--background), transparent 50%)",
        borderColor: border,
        color: textColor,
      };
    }

    if (idx === question.correct) {
      return { ...base, background: 'color-mix(in srgb, var(--secondary), transparent 80%)', borderColor: 'var(--secondary)', color: 'var(--secondary)' };
    }
    if (idx === selected && idx !== question.correct) {
      return { ...base, background: 'color-mix(in srgb, var(--destructive), transparent 85%)', borderColor: 'var(--destructive)', color: 'var(--destructive)' };
    }
    return { ...base, background: "color-mix(in srgb, var(--muted), transparent 95%)", borderColor: border, color: subColor, opacity: 0.6 };
  };

  const handleGenerateCourseQuiz = async () => {
    if (!selectedCourseId) return;
    
    setIsGenerating(true);
    try {
      // 1. Collect all file IDs for this course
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
        toast.error("No documents found in this course to generate a quiz from.");
        return;
      }
      
      toast.info(`Training AI on ${fileIds.length} course documents...`);
      
      // 2. Generate the advanced 20-question quiz
      const result = await generateAdvancedQuiz({
        fileIds,
        count: 20,
        difficulty: 'medium'
      });
      
      if (result && Array.isArray(result) && result.length > 0) {
        setDynamicQuestions(result);
        setQuizIndex(0);
        resetQuiz();
        toast.success(`Generated a Master Quiz with ${result.length} questions!`);
      } else {
        throw new Error("Empty quiz result");
      }
    } catch (err) {
      console.error("Course quiz generation failed:", err);
      toast.error("Failed to generate course quiz. Try again later.");
    } finally {
      setIsGenerating(false);
    }
  };

  const pct = Math.round((score / total) * 100);

  return (
    <div style={{ background: bg, backdropFilter: 'blur(12px)', borderRadius: '16px', padding: '20px', border: `1px solid ${border}`, display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Header - Only show if not hidden */}
      {!hideMastery && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', padding: '12px', background: 'color-mix(in srgb, var(--primary), transparent 95%)', borderRadius: '12px', border: `1px dashed ${border}` }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: textColor, fontSize: '13px', fontWeight: '700' }}>
            <Sparkles size={14} color="var(--secondary)" />
            Course Mastery Quiz
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <select
              value={selectedCourseId}
              onChange={e => setSelectedCourseId(e.target.value)}
              style={{
                flex: 1,
                background: bg,
                border: `1px solid ${border}`,
                borderRadius: '8px',
                padding: '8px',
                color: textColor,
                fontSize: '12px',
                outline: 'none',
                cursor: 'pointer'
              }}
            >
              <option value="">Select a Classroom Course...</option>
              {classroomCourses.map(c => (
                 <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <button
              onClick={handleGenerateCourseQuiz}
              disabled={!selectedCourseId || isGenerating}
              style={{
                padding: '0 16px',
                background: isGenerating ? 'transparent' : 'linear-gradient(135deg, var(--secondary), var(--primary))',
                border: isGenerating ? `1px solid ${border}` : 'none',
                borderRadius: '8px',
                color: 'white',
                fontSize: '12px',
                fontWeight: '700',
                cursor: (!selectedCourseId || isGenerating) ? 'default' : 'pointer',
                opacity: (!selectedCourseId || isGenerating) ? 0.5 : 1,
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              {isGenerating ? <Loader2 size={13} className="spin-animation" style={{ animation: "spin 1s linear infinite" }} /> : <BookOpen size={13} />}
              {isGenerating ? 'Generating... (may take a minute)' : 'Generate Mastery Quiz'}
            </button>
          </div>
          <p style={{ margin: 0, fontSize: '10px', color: subColor, fontWeight: '500' }}>
            AI will scan ALL course documents to build a comprehensive assessment.
          </p>
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ padding: '10px', background: 'color-mix(in srgb, var(--primary), transparent 90%)', borderRadius: '12px' }}>
            <Brain size={24} color="var(--primary)" />
          </div>
          <h2 style={{ fontSize: '18px', fontWeight: '900', color: textColor, letterSpacing: '-0.5px' }}>
            {dynamicQuestions ? 'Interactive Quiz' : 'Mastery Quiz'}
          </h2>
        </div>
        {/* Topic selector */}
        <select
          value={quizIndex % quizzesToUse.length}
          onChange={e => { setQuizIndex(+e.target.value); resetQuiz(); }}
          disabled={!!dynamicQuestions}
          style={{
            background: "color-mix(in srgb, var(--background), transparent 20%)",
            border: `1px solid ${border}`,
            borderRadius: '8px',
            padding: '4px 8px',
            color: textColor,
            fontSize: '12px',
            cursor: 'pointer',
            outline: 'none',
            opacity: 1
          }}
        >
          {quizzesToUse.map((q, i) => (
            <option key={i} value={i} style={{ background: "var(--card)" }}>
              {q.topic}
            </option>
          ))}
        </select>
      </div>

      {!finished ? (
        <>
          {/* Progress & Timer Area */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1 }}>
              <div style={{ flex: 1, height: '6px', background: "color-mix(in srgb, var(--muted), transparent 85%)", borderRadius: '3px', overflow: 'hidden' }}>
                <div style={{ width: `${((currentQ) / total) * 100}%`, height: '100%', background: 'linear-gradient(90deg, var(--primary), var(--secondary))', transition: 'width 0.4s cubic-bezier(0.4, 0, 0.2, 1)' }} />
              </div>
              <span style={{ fontSize: '12px', fontWeight: '800', color: subColor }}>{currentQ + 1} / {total}</span>
            </div>
            
            {timeLeft !== null && (
              <div style={{ 
                marginLeft: '16px', 
                padding: '6px 16px', 
                background: timeLeft < 300 ? 'var(--destructive)' : 'color-mix(in srgb, var(--primary), transparent 90%)', 
                color: timeLeft < 300 ? 'white' : 'var(--primary)', 
                borderRadius: '20px', 
                fontSize: '14px', 
                fontWeight: '900',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                transition: 'all 0.3s'
              }}>
                <Clock size={18} className={timeLeft < 300 ? "animate-pulse" : ""} />
                {formatTime(timeLeft)}
              </div>
            )}
          </div>

          {/* Question */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', margin: '15px 0' }}>
            <h3 style={{ 
              fontSize: '18px', 
              fontWeight: '800', 
              color: textColor, 
              lineHeight: '1.4',
              marginBottom: '16px'
            }}>
              <span style={{ color: 'var(--primary)', marginRight: '10px' }}>{currentQ + 1}.</span>
              {question.question}
            </h3>

            <div style={{ display: 'grid', gap: '14px' }}>
              {question.options.map((opt, i) => {
                const isCorrect = i === question.correct;
                const isSelected = selected === i;
                
                let bgColor = "color-mix(in srgb, var(--muted), transparent 90%)";
                let bColor = "transparent";
                if (answered) {
                  if (isSelected) {
                    bgColor = isCorrect ? 'color-mix(in srgb, var(--primary), transparent 85%)' : 'color-mix(in srgb, var(--destructive), transparent 85%)';
                    bColor = isCorrect ? 'var(--primary)' : 'var(--destructive)';
                  } else if (isCorrect) {
                    bgColor = 'color-mix(in srgb, var(--primary), transparent 90%)';
                    bColor = 'color-mix(in srgb, var(--primary), transparent 50%)';
                  }
                } else if (isSelected) {
                  bgColor = "color-mix(in srgb, var(--secondary), transparent 85%)";
                  bColor = "var(--secondary)";
                }

                return (
                  <button
                    key={i}
                    onClick={() => handleAnswer(i)}
                    style={{
                      width: '100%',
                      padding: '12px 18px',
                      borderRadius: '12px',
                      border: `2px solid ${bColor}`,
                      background: bgColor,
                      textAlign: 'left',
                      fontSize: '14px',
                      fontWeight: '600',
                      color: textColor,
                      cursor: answered ? 'default' : 'pointer',
                      transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px'
                    }}
                  >
                    <div style={{ 
                      width: '24px', 
                      height: '24px', 
                      borderRadius: '50%', 
                      background: 'white', 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'center',
                      fontSize: '12px',
                      fontWeight: '800',
                      color: 'var(--secondary)',
                      boxShadow: '0 2px 5px rgba(0,0,0,0.05)',
                      flexShrink: 0
                    }}>
                      {String.fromCharCode(65 + i)}
                    </div>
                    <span style={{ flex: 1 }}>{opt}</span>
                    {answered && isSelected && (isCorrect ? <CheckCircle size={18} color="var(--primary)" /> : <XCircle size={18} color="var(--destructive)" />)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Next button */}
          {answered && (
            <button
              id="quiz-next-btn"
              onClick={handleNext}
              style={{
                padding: '14px',
                background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
                color: 'white',
                borderRadius: '12px',
                fontSize: '15px',
                fontWeight: '800',
                cursor: 'pointer',
                transition: 'all 0.2s',
                border: 'none',
                boxShadow: '0 10px 20px color-mix(in srgb, var(--primary), transparent 80%)'
              }}
              onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
              onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
            >
              {currentQ + 1 < total ? 'Continue Challenge →' : 'See Mastery Analysis'}
            </button>
          )}
        </>
      ) : (
        /* Results screen */
        <div style={{ textAlign: 'center', padding: '40px 0' }}>
          <Trophy size={60} color={pct >= 75 ? 'var(--secondary)' : pct >= 50 ? 'var(--primary)' : 'var(--muted-foreground)'} style={{ marginBottom: '20px' }} />
          <h3 style={{ margin: '0 0 6px 0', fontSize: '24px', fontWeight: '900', color: textColor }}>
            {pct >= 75 ? '🎉 Excellent!' : pct >= 50 ? '👍 Good effort!' : '📚 Keep practising!'}
          </h3>
          <p style={{ margin: '0 0 4px 0', fontSize: '48px', fontWeight: '900', color: pct >= 75 ? 'var(--secondary)' : pct >= 50 ? 'var(--primary)' : 'var(--destructive)' }}>
            {score} / {total}
          </p>
          <p style={{ margin: '0 0 30px 0', fontSize: '16px', color: subColor }}>{pct}% correct</p>
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
            <button
              onClick={resetQuiz}
              style={{
                padding: '12px 24px',
                background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
                color: 'white',
                border: 'none',
                borderRadius: '12px',
                fontSize: '14px',
                fontWeight: '700',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                transition: 'all 0.2s'
              }}
              onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.03)'}
              onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
            >
              <RotateCcw size={16} /> Try Again
            </button>
            {!dynamicQuestions && (
              <button
                onClick={() => { setQuizIndex((quizIndex + 1) % SAMPLE_QUIZZES.length); resetQuiz(); }}
                style={{
                  padding: '12px 24px',
                  background: 'color-mix(in srgb, var(--muted), transparent 85%)',
                  color: textColor,
                  border: `1px solid ${border}`,
                  borderRadius: '12px',
                  fontSize: '14px',
                  fontWeight: '700',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.03)'}
                onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
              >
                Next Topic →
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default PracticeQuiz;

