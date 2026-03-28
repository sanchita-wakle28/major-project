import React, { useState, useEffect } from 'react';
import { useAppContext } from '../../context/AppContext';
import { Brain, CheckCircle, XCircle, RotateCcw, Trophy, BookOpen, Loader2, Sparkles } from 'lucide-react';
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

const PracticeQuiz = ({ dynamicQuestions: externalDynamic }: { dynamicQuestions?: QuizQuestion[] | null }) => {
  const { theme, classroomCourses, classroomAssignments, classroomAnnouncements } = useAppContext();
  
  const [dynamicQuestions, setDynamicQuestions] = useState<QuizQuestion[] | null>(externalDynamic || null);
  const [selectedCourseId, setSelectedCourseId] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [quizIndex, setQuizIndex] = useState(0);
  const [currentQ, setCurrentQ] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [answered, setAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  // Sync with external dynamic questions if provided
  useEffect(() => {
    if (externalDynamic) {
      setDynamicQuestions(externalDynamic);
    }
  }, [externalDynamic]);

  const resetQuiz = () => {
    setCurrentQ(0);
    setSelected(null);
    setAnswered(false);
    setScore(0);
    setFinished(false);
  };

  useEffect(() => {
    if (dynamicQuestions) {
      setQuizIndex(0);
      resetQuiz();
    }
  }, [dynamicQuestions]);

  const quizzesToUse = dynamicQuestions ? [{ topic: 'AI Generated Quiz', questions: dynamicQuestions }] : SAMPLE_QUIZZES;
  const quiz = quizzesToUse[quizIndex % quizzesToUse.length];
  const question = quiz.questions[currentQ] || quiz.questions[0];
  const total = quiz.questions.length;

  const bg = "hsl(var(--card) / 0.8)";
  const border = "hsl(var(--border) / 0.5)";
  const textColor = "hsl(var(--foreground))";
  const subColor = "hsl(var(--muted-foreground))";

  const handleAnswer = (idx: number) => {
    if (answered) return;
    setSelected(idx);
    setAnswered(true);
    if (idx === question.correct) setScore(s => s + 1);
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
        background: "hsl(var(--background) / 0.5)",
        borderColor: border,
        color: textColor,
      };
    }

    if (idx === question.correct) {
      return { ...base, background: 'hsl(var(--secondary) / 0.2)', borderColor: 'hsl(var(--secondary))', color: 'hsl(var(--secondary))' };
    }
    if (idx === selected && idx !== question.correct) {
      return { ...base, background: 'hsl(var(--destructive) / 0.15)', borderColor: 'hsl(var(--destructive))', color: 'hsl(var(--destructive))' };
    }
    return { ...base, background: "hsl(var(--muted) / 0.05)", borderColor: border, color: subColor, opacity: 0.6 };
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
      {/* Header */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', padding: '12px', background: 'hsl(var(--primary) / 0.05)', borderRadius: '12px', border: `1px dashed ${border}` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: textColor, fontSize: '13px', fontWeight: '700' }}>
          <Sparkles size={14} color="hsl(var(--secondary))" />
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
              background: isGenerating ? 'transparent' : 'linear-gradient(135deg, hsl(var(--secondary)), hsl(var(--primary)))',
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

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Brain size={18} color="hsl(var(--primary))" />
          <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '700', color: textColor }}>Practice Quiz</h3>
        </div>
        {/* Topic selector */}
        <select
          value={quizIndex % quizzesToUse.length}
          onChange={e => { setQuizIndex(+e.target.value); resetQuiz(); }}
          disabled={!!dynamicQuestions}
          style={{
            background: "hsl(var(--background) / 0.8)",
            border: `1px solid ${border}`,
            borderRadius: '8px',
            padding: '4px 8px',
            color: textColor,
            fontSize: '12px',
            cursor: dynamicQuestions ? 'not-allowed' : 'pointer',
            outline: 'none',
            opacity: dynamicQuestions ? 0.7 : 1
          }}
        >
          {quizzesToUse.map((q, i) => (
            <option key={i} value={i} style={{ background: "hsl(var(--card))" }}>
              {q.topic}
            </option>
          ))}
        </select>
      </div>

      {!finished ? (
        <>
          {/* Progress */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ flex: 1, height: '4px', background: "hsl(var(--muted) / 0.2)", borderRadius: '2px', overflow: 'hidden' }}>
              <div style={{ width: `${((currentQ) / total) * 100}%`, height: '100%', background: 'linear-gradient(90deg, hsl(var(--primary)), hsl(var(--secondary)))', borderRadius: '2px', transition: 'width 0.4s ease' }} />
            </div>
            <span style={{ fontSize: '12px', color: subColor, whiteSpace: 'nowrap' }}>{currentQ + 1} / {total}</span>
          </div>

          {/* Question */}
          <div style={{ background: "hsl(var(--primary) / 0.1)", borderRadius: "12px", padding: "16px", borderLeft: "3px solid hsl(var(--primary))" }}>
            <p style={{ margin: 0, fontSize: "14px", fontWeight: "600", color: textColor, lineHeight: "1.5" }}>
              {question.question}
            </p>
          </div>

          {/* Options */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {question.options.map((opt, idx) => (
              <div
                key={idx}
                onClick={() => handleAnswer(idx)}
                style={getOptionStyle(idx)}
                onMouseEnter={e => { if (!answered) (e.currentTarget as HTMLElement).style.transform = 'translateX(4px)'; }}
                onMouseLeave={e => { if (!answered) (e.currentTarget as HTMLElement).style.transform = 'translateX(0)'; }}
              >
                {answered && idx === question.correct && <CheckCircle size={15} color="#10b981" />}
                {answered && idx === selected && idx !== question.correct && <XCircle size={15} color="#ef4444" />}
                {(!answered || (idx !== question.correct && idx !== selected)) && (
                  <span style={{ width: '15px', height: '15px', borderRadius: '50%', border: `1.5px solid ${border}`, display: 'inline-block', flexShrink: 0 }} />
                )}
                <span>{opt}</span>
              </div>
            ))}
          </div>

          {/* Next button */}
          {answered && (
            <button
              onClick={handleNext}
              style={{
                padding: '11px',
                background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--secondary)))',
                color: 'hsl(var(--primary-foreground))',
                borderRadius: '10px',
                fontSize: '14px',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.2s',
                border: 'none'
              }}
              onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.02)'}
              onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
            >
              {currentQ + 1 < total ? 'Next Question →' : 'See Results'}
            </button>
          )}
        </>
      ) : (
        /* Results screen */
        <div style={{ textAlign: 'center', padding: '10px 0' }}>
          <Trophy size={40} color={pct >= 75 ? 'hsl(var(--secondary))' : pct >= 50 ? 'hsl(var(--primary))' : 'hsl(var(--muted-foreground))'} style={{ marginBottom: '12px' }} />
          <h3 style={{ margin: '0 0 6px 0', fontSize: '20px', fontWeight: '700', color: textColor }}>
            {pct >= 75 ? '🎉 Excellent!' : pct >= 50 ? '👍 Good effort!' : '📚 Keep practising!'}
          </h3>
          <p style={{ margin: '0 0 4px 0', fontSize: '28px', fontWeight: '800', color: pct >= 75 ? 'hsl(var(--secondary))' : pct >= 50 ? 'hsl(var(--primary))' : 'hsl(var(--destructive))' }}>
            {score} / {total}
          </p>
          <p style={{ margin: '0 0 20px 0', fontSize: '14px', color: subColor }}>{pct}% correct</p>
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
            <button
              onClick={resetQuiz}
              style={{
                padding: '10px 20px',
                background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--secondary)))',
                color: 'hsl(var(--primary-foreground))',
                border: 'none',
                borderRadius: '10px',
                fontSize: '13px',
                fontWeight: '600',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                transition: 'all 0.2s'
              }}
              onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.03)'}
              onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
            >
              <RotateCcw size={14} /> Try Again
            </button>
            {!dynamicQuestions && (
              <button
                onClick={() => { setQuizIndex((quizIndex + 1) % SAMPLE_QUIZZES.length); resetQuiz(); }}
                style={{
                  padding: '10px 20px',
                  background: 'hsl(var(--muted) / 0.15)',
                  color: textColor,
                  border: `1px solid ${border}`,
                  borderRadius: '10px',
                  fontSize: '13px',
                  fontWeight: '600',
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
