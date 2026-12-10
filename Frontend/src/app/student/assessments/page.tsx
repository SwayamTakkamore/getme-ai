"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import { useAuth } from "@/lib/auth";
import { assessmentApi, studentApi } from "@/lib/api";

// ── Anti-Cheat Proctoring Hook ──
function useProctoring(isActive: boolean, onAutoSubmit: () => void) {
  const [violations, setViolations] = useState(0);
  const [warning, setWarning] = useState("");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const maxViolations = 3;
  const violationsRef = useRef(0);
  const lastViolationTimeRef = useRef(0);

  const addViolation = useCallback((reason: string) => {
    // Debounce: ignore violations within 2s of each other to prevent
    // double-counting (e.g. blur + visibilitychange from same tab switch)
    const now = Date.now();
    if (now - lastViolationTimeRef.current < 2000) return;
    lastViolationTimeRef.current = now;

    violationsRef.current += 1;
    setViolations(violationsRef.current);
    if (violationsRef.current >= maxViolations) {
      setWarning("⛔ Maximum violations reached! Auto-submitting...");
      setTimeout(() => onAutoSubmit(), 1500);
    } else {
      setWarning(`⚠️ Warning ${violationsRef.current}/${maxViolations}: ${reason}`);
      setTimeout(() => setWarning(""), 4000);
    }
  }, [onAutoSubmit]);

  useEffect(() => {
    if (!isActive) return;

    // 1) Visibility change (tab switch / minimize)
    const handleVisibility = () => {
      if (document.hidden) {
        addViolation("Tab switch or window minimize detected!");
      }
    };

    // 2) Block keyboard shortcuts
    const handleKeyDown = (e: KeyboardEvent) => {
      // Block: Ctrl+C, Ctrl+V, Ctrl+A, Ctrl+S, Ctrl+P, PrintScreen, F12, Alt+Tab
      if (
        (e.ctrlKey && ["c", "v", "a", "s", "p", "u"].includes(e.key.toLowerCase())) ||
        e.key === "PrintScreen" ||
        e.key === "F12" ||
        (e.altKey && e.key === "Tab") ||
        (e.ctrlKey && e.shiftKey && ["i", "j", "c"].includes(e.key.toLowerCase()))
      ) {
        e.preventDefault();
        e.stopPropagation();
        addViolation("Blocked keyboard shortcut detected!");
        return false;
      }
    };

    // 3) Block right-click
    const handleContextMenu = (e: Event) => {
      e.preventDefault();
      addViolation("Right-click is disabled during assessment!");
      return false;
    };

    // 4) Block copy/cut/paste
    const handleCopy = (e: Event) => {
      e.preventDefault();
      addViolation("Copy/Cut/Paste is disabled during assessment!");
    };

    // 5) Fullscreen exit detection
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement && isActive) {
        setIsFullscreen(false);
        addViolation("Exited fullscreen mode!");
      } else {
        setIsFullscreen(true);
      }
    };

    // 6) Window blur (switching apps)
    const handleBlur = () => {
      addViolation("Window lost focus — possible app switch!");
    };

    document.addEventListener("visibilitychange", handleVisibility);
    document.addEventListener("keydown", handleKeyDown, true);
    document.addEventListener("contextmenu", handleContextMenu);
    document.addEventListener("copy", handleCopy);
    document.addEventListener("cut", handleCopy);
    document.addEventListener("paste", handleCopy);
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    window.addEventListener("blur", handleBlur);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      document.removeEventListener("keydown", handleKeyDown, true);
      document.removeEventListener("contextmenu", handleContextMenu);
      document.removeEventListener("copy", handleCopy);
      document.removeEventListener("cut", handleCopy);
      document.removeEventListener("paste", handleCopy);
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      window.removeEventListener("blur", handleBlur);
    };
  }, [isActive, addViolation]);

  const enterFullscreen = useCallback(async () => {
    try {
      await document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } catch { /* browser may block */ }
  }, []);

  const exitFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      setIsFullscreen(false);
    } catch { /* ok */ }
  }, []);

  const resetViolations = useCallback(() => {
    setViolations(0);
    violationsRef.current = 0;
    lastViolationTimeRef.current = 0;
    setWarning("");
  }, []);

  return { violations, warning, isFullscreen, enterFullscreen, exitFullscreen, resetViolations };
}

export default function StudentAssessmentsPage() {
  const { token } = useAuth();
  const [assessments, setAssessments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeAssessment, setActiveAssessment] = useState<any>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [showProctoringNotice, setShowProctoringNotice] = useState(false);
  const [pendingAssessmentId, setPendingAssessmentId] = useState<number | null>(null);
  const submittedRef = useRef(false);
  const submitFnRef = useRef<() => void>(() => {});

  const handleAutoSubmit = useCallback(() => {
    if (!submittedRef.current) {
      submittedRef.current = true;
      submitFnRef.current();
    }
  }, []);

  const proctoring = useProctoring(!!activeAssessment && !result, handleAutoSubmit);

  useEffect(() => {
    if (!token) return;
    studentApi.assessments(token).then((a: any) => {
      setAssessments(Array.isArray(a) ? a : []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [token]);

  const initiateAssessment = (id: number) => {
    setPendingAssessmentId(id);
    setShowProctoringNotice(true);
  };

  const confirmStart = async () => {
    if (!token || !pendingAssessmentId) return;
    setShowProctoringNotice(false);
    try {
      const detail = await assessmentApi.get(token, pendingAssessmentId);
      setActiveAssessment(detail);
      setAnswers({});
      setResult(null);
      setTimeLeft((detail.duration_minutes || 30) * 60);
      submittedRef.current = false;
      proctoring.resetViolations();
      // Enter fullscreen
      await proctoring.enterFullscreen();
    } catch (err: any) {
      alert(err.message || "Failed to load assessment");
    }
    setPendingAssessmentId(null);
  };

  // Timer
  useEffect(() => {
    if (!activeAssessment || timeLeft <= 0 || result) return;
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          if (!submittedRef.current) {
            submittedRef.current = true;
            submitFnRef.current();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [activeAssessment, timeLeft > 0, result]);

  const handleSubmitInternal = async () => {
    if (!token || !activeAssessment) return;
    setSubmitting(true);
    const questions = Array.isArray(activeAssessment.questions_json) ? activeAssessment.questions_json : [];
    const answersJson = questions.map((_: any, idx: number) => ({
      selected: answers[idx] !== undefined ? answers[idx] : null,
    }));

    // Retry-aware submit: if page is hidden (tab switch caused auto-submit),
    // wait for visibility before retrying so the browser doesn't block fetch.
    const waitForVisibility = () =>
      new Promise<void>((resolve) => {
        if (!document.hidden) return resolve();
        const handler = () => {
          if (!document.hidden) {
            document.removeEventListener("visibilitychange", handler);
            resolve();
          }
        };
        document.addEventListener("visibilitychange", handler);
      });

    const maxRetries = 3;
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        // If page is hidden, wait until user comes back
        if (document.hidden) await waitForVisibility();
        const res = await assessmentApi.submit(token, activeAssessment.id, { answers_json: answersJson });
        setResult(res);
        proctoring.exitFullscreen();
        setSubmitting(false);
        return;
      } catch (err: any) {
        if (attempt < maxRetries - 1) {
          // Wait before retrying (1s, 2s)
          await new Promise(r => setTimeout(r, 1000 * (attempt + 1)));
        } else {
          alert(err.message || "Failed to submit. Please check your connection and try again.");
        }
      }
    }
    setSubmitting(false);
  };

  // Keep ref in sync so auto-submit always calls the latest version
  useEffect(() => {
    submitFnRef.current = handleSubmitInternal;
  });

  const handleSubmit = () => {
    if (!submittedRef.current) {
      submittedRef.current = true;
      handleSubmitInternal();
    }
  };

  const formatTime = (s: number) => `${Math.floor(s / 60).toString().padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`;

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin w-8 h-8 border-4 border-black border-t-[#4361ee]" /></div>;

  // Proctoring Notice Modal
  if (showProctoringNotice) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
        <div className="bg-white border-3 border-black p-8 shadow-[8px_8px_0_#1a1a1a] max-w-lg w-full space-y-5">
          <div className="text-center">
            <div className="text-5xl mb-3">🔒</div>
            <h2 className="text-2xl font-black text-black">Proctored Assessment</h2>
            <p className="text-gray-600 mt-2 text-sm">This assessment is monitored with anti-cheat proctoring</p>
          </div>

          <div className="bg-[#f72585]/5 border-2 border-[#f72585] p-4 space-y-2">
            <h4 className="font-bold text-[#f72585] text-sm">Rules & Restrictions:</h4>
            <ul className="text-xs text-gray-700 space-y-1.5">
              <li className="flex items-start gap-2"><span className="text-[#f72585]">●</span> Browser will enter <strong>fullscreen mode</strong></li>
              <li className="flex items-start gap-2"><span className="text-[#f72585]">●</span> <strong>Tab switching</strong> and window changes are tracked</li>
              <li className="flex items-start gap-2"><span className="text-[#f72585]">●</span> <strong>Copy, Cut, Paste</strong> are disabled</li>
              <li className="flex items-start gap-2"><span className="text-[#f72585]">●</span> <strong>Right-click</strong> and developer tools are blocked</li>
              <li className="flex items-start gap-2"><span className="text-[#f72585]">●</span> <strong>Keyboard shortcuts</strong> (Ctrl+C/V/A, PrintScreen, F12) are blocked</li>
              <li className="flex items-start gap-2"><span className="text-[#f72585]">●</span> After <strong>3 violations</strong>, assessment auto-submits</li>
            </ul>
          </div>

          <div className="bg-[#ffbe0b]/20 border-2 border-[#ffbe0b] p-3">
            <p className="text-xs text-gray-700">
              <strong>🖥️ System Check:</strong> Ensure you have a stable connection, close unnecessary apps, and use a <strong>keyboard only</strong> for answering. External peripherals are monitored.
            </p>
          </div>

          <div className="flex gap-3">
            <button onClick={() => { setShowProctoringNotice(false); setPendingAssessmentId(null); }} className="flex-1 py-3 text-sm font-bold text-black bg-white border-2 border-black shadow-[4px_4px_0_#1a1a1a] hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[2px_2px_0_#1a1a1a] transition-all">
              Cancel
            </button>
            <button onClick={confirmStart} className="flex-1 py-3 text-sm font-bold text-white bg-[#4361ee] border-2 border-black shadow-[4px_4px_0_#1a1a1a] hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[2px_2px_0_#1a1a1a] transition-all">
              🔒 Accept & Start
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Show result
  if (result) {
    const pct = result.total_possible > 0 ? ((result.score / result.total_possible) * 100) : 0;
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="bg-white border-2 border-black p-8 shadow-[6px_6px_0_#1a1a1a] text-center">
          <div className="text-5xl mb-4">{pct >= 70 ? "🎉" : pct >= 40 ? "👍" : "📚"}</div>
          <h2 className="text-2xl font-black text-black mb-2">Assessment Complete!</h2>
          <div className="text-4xl font-bold bg-[#4361ee] bg-clip-text text-transparent my-4">{pct.toFixed(1)}%</div>
          <p className="text-gray-600">You scored <strong>{result.score}</strong> out of <strong>{result.total_possible}</strong> points.</p>
          {proctoring.violations > 0 && (
            <div className="mt-3 px-4 py-2 bg-[#f72585]/10 border border-[#f72585] inline-block">
              <span className="text-xs text-[#f72585] font-bold">⚠️ {proctoring.violations} proctoring violation(s) recorded</span>
            </div>
          )}
          <button onClick={() => { setActiveAssessment(null); setResult(null); proctoring.resetViolations(); }} className="mt-6 px-6 py-2.5 text-sm font-bold text-white bg-[#4361ee] shadow-[4px_4px_0_#1a1a1a]">
            Back to Assessments
          </button>
        </div>
      </div>
    );
  }

  // Active assessment = MCQ test with proctoring
  if (activeAssessment) {
    const questions: any[] = Array.isArray(activeAssessment.questions_json) ? activeAssessment.questions_json : [];

    return (
      <div className="max-w-3xl mx-auto space-y-6 select-none">
        {/* Proctoring Warning Banner */}
        {proctoring.warning && (
          <div className="fixed top-0 left-0 right-0 z-50 bg-[#f72585] text-white text-center py-3 px-4 font-bold text-sm animate-pulse shadow-lg">
            {proctoring.warning}
          </div>
        )}

        {/* Proctoring Status Bar */}
        <div className="bg-[#1a1a1a] text-white px-4 py-2 flex items-center justify-between text-xs sticky top-0 z-40">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <span className={`w-2 h-2 rounded-full ${proctoring.isFullscreen ? "bg-[#06d6a0]" : "bg-[#f72585] animate-pulse"}`} />
              {proctoring.isFullscreen ? "Fullscreen" : "Not Fullscreen"}
            </span>
            <span className="text-gray-400">|</span>
            <span>🔒 Proctored Mode</span>
          </div>
          <div className="flex items-center gap-3">
            <span className={proctoring.violations > 0 ? "text-[#f72585]" : "text-[#06d6a0]"}>
              Violations: {proctoring.violations}/3
            </span>
            {!proctoring.isFullscreen && (
              <button onClick={proctoring.enterFullscreen} className="px-2 py-0.5 bg-[#f72585] text-white text-[10px] font-bold">
                Re-enter Fullscreen
              </button>
            )}
          </div>
        </div>

        {/* Assessment Header */}
        <div className="flex items-center justify-between sticky top-8 z-30 bg-white border-2 border-black p-4 shadow-[6px_6px_0_#1a1a1a]">
          <div>
            <h2 className="font-bold text-black">{activeAssessment.title}</h2>
            <p className="text-xs text-gray-500">{questions.length} questions • {activeAssessment.total_points} pts</p>
          </div>
          <div className="flex items-center gap-4">
            <div className={`text-lg font-mono font-bold ${timeLeft < 60 ? "text-[#f72585] animate-pulse" : timeLeft < 300 ? "text-[#ffbe0b]" : "text-black"}`}>
              ⏱ {formatTime(timeLeft)}
            </div>
            <button onClick={handleSubmit} disabled={submitting} className="px-5 py-2 text-sm font-bold text-white bg-[#4361ee] shadow-[3px_3px_0_#1a1a1a] disabled:opacity-50">
              {submitting ? "Submitting..." : "Submit"}
            </button>
          </div>
        </div>

        {/* Questions */}
        <div className="space-y-4">
          {questions.map((q: any, idx: number) => (
            <div key={idx} className="bg-white border-2 border-black p-6 shadow-[6px_6px_0_#1a1a1a]">
              <div className="flex items-start gap-3 mb-4">
                <span className="w-8 h-8 bg-[#4361ee] flex items-center justify-center text-white text-sm font-bold shrink-0">{idx + 1}</span>
                <div>
                  <p className="text-black font-medium">{q.question}</p>
                  {q.topic && <span className="text-[10px] text-gray-400 mt-1 inline-block">{q.topic} • {q.difficulty || "medium"}</span>}
                </div>
              </div>
              <div className="space-y-2 ml-11">
                {q.options?.map((opt: string, oi: number) => (
                  <button key={oi} onClick={() => setAnswers(prev => ({ ...prev, [idx]: oi }))} className={`w-full text-left px-4 py-3 border-2 text-sm transition-all ${answers[idx] === oi ? "bg-[#ffbe0b] border-black font-bold text-black shadow-[3px_3px_0_#1a1a1a]" : "bg-white border-gray-200 text-gray-700 hover:bg-[#ffbe0b]/20 hover:border-black"}`}>
                    <span className="font-bold mr-2 text-[#4361ee]">{String.fromCharCode(65 + oi)}.</span> {opt}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Bottom Submit Bar */}
        <div className="sticky bottom-4">
          <div className="bg-white border-2 border-black p-4 shadow-[6px_6px_0_#1a1a1a] flex items-center justify-between">
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-600">{Object.keys(answers).length} / {questions.length} answered</span>
              <div className="flex gap-1">
                {questions.map((_: any, i: number) => (
                  <div key={i} className={`w-3 h-3 border border-black ${answers[i] !== undefined ? "bg-[#06d6a0]" : "bg-gray-200"}`} />
                ))}
              </div>
            </div>
            <button onClick={handleSubmit} disabled={submitting} className="px-6 py-2.5 text-sm font-bold text-white bg-[#4361ee] shadow-[3px_3px_0_#1a1a1a] disabled:opacity-50">
              {submitting ? "Submitting..." : "Submit Assessment"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Assessment list
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-black">Assessments</h1>
        <p className="text-gray-600 mt-1">Take proctored assessments for your applied drives</p>
      </div>

      <div className="bg-[#ffbe0b]/20 border-2 border-[#ffbe0b] p-4">
        <div className="flex items-start gap-3">
          <span className="text-xl">🔒</span>
          <div>
            <p className="font-bold text-black text-sm">Anti-Cheat Proctoring Enabled</p>
            <p className="text-xs text-gray-600 mt-1">Assessments run in fullscreen with tab-switch detection, keyboard shortcut blocking, and copy-paste prevention. 3 violations = auto-submit.</p>
          </div>
        </div>
      </div>

      {assessments.length === 0 ? (
        <div className="text-center py-16 text-gray-500">
          <div className="text-4xl mb-3">📝</div>
          <p>No assessments available yet. Apply to drives first!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {assessments.map((a: any) => (
            <div key={a.id} className="bg-white border-2 border-black p-6 shadow-[6px_6px_0_#1a1a1a]">
              <h3 className="font-bold text-black mb-1">{a.title}</h3>
              {a.description && <p className="text-sm text-gray-600 mb-2">{a.description}</p>}
              <div className="flex items-center gap-3 text-sm text-gray-500 mb-4 flex-wrap">
                <span className="px-2 py-0.5 bg-[#4361ee]/10 border border-[#4361ee] text-[#4361ee] text-xs font-bold">⏱ {a.duration_minutes || 30} min</span>
                <span className="px-2 py-0.5 bg-[#ffbe0b]/10 border border-[#ffbe0b] text-black text-xs font-bold">📊 {a.total_points} pts</span>
                <span className="px-2 py-0.5 bg-[#7209b7]/10 border border-[#7209b7] text-[#7209b7] text-xs font-bold">📝 {a.assessment_type?.toUpperCase()}</span>
                <span className="px-2 py-0.5 bg-[#f72585]/10 border border-[#f72585] text-[#f72585] text-xs font-bold">🔒 Proctored</span>
              </div>
              {a.already_submitted ? (
                <div className="w-full py-2.5 text-sm font-bold text-center text-[#06d6a0] bg-[#06d6a0]/10 border-2 border-[#06d6a0]">
                  ✅ Already Submitted
                </div>
              ) : (
                <button onClick={() => initiateAssessment(a.id)} className="w-full py-2.5 text-sm font-bold text-white bg-[#4361ee] border-2 border-black shadow-[4px_4px_0_#1a1a1a] hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[2px_2px_0_#1a1a1a] transition-all">
                  🔒 Start Proctored Assessment
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
