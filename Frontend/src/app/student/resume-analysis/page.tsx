"use client";
import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/lib/auth";
import { studentApi } from "@/lib/api";
import Link from "next/link";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  PieChart, Pie, Cell,
} from "recharts";

const COLORS = ["#4361ee", "#f72585", "#06d6a0", "#ffbe0b", "#7209b7", "#fb5607"];

/* ── Required resume sections the AI checks ── */
const REQUIRED_SECTIONS: { key: string; label: string; icon: string; tip: string }[] = [
  { key: "contact_info", label: "Contact Information", icon: "📇", tip: "Add name, email, phone number, LinkedIn, and location at the top of your resume." },
  { key: "education", label: "Education", icon: "🎓", tip: "Include degree, university, branch, CGPA/percentage, and graduation year." },
  { key: "skills", label: "Skills", icon: "💡", tip: "List technical skills (languages, frameworks), soft skills, and tools/platforms." },
  { key: "experience", label: "Work Experience", icon: "💼", tip: "Add internships, jobs, or freelance work with role, company, duration, and key achievements." },
  { key: "projects", label: "Projects", icon: "🚀", tip: "Include 2-4 projects with title, tech stack, description, and links (GitHub/demo)." },
  { key: "formatting", label: "Formatting & Structure", icon: "📐", tip: "Use clear headings, consistent fonts, bullet points, and keep it 1-2 pages." },
];

/* ── Required profile fields for accurate AI predictions ── */
const REQUIRED_PROFILE_FIELDS: { key: string; label: string; icon: string; type: "text" | "number"; placeholder: string }[] = [
  { key: "cgpa", label: "CGPA", icon: "📊", type: "number", placeholder: "8.5" },
  { key: "branch", label: "Branch", icon: "🏫", type: "text", placeholder: "Computer Science" },
  { key: "degree", label: "Degree", icon: "🎓", type: "text", placeholder: "B.Tech" },
  { key: "skills", label: "Skills", icon: "💡", type: "text", placeholder: "Python, React, SQL" },
  { key: "tenth_score", label: "10th Score (%)", icon: "🔟", type: "number", placeholder: "92.5" },
  { key: "twelfth_score", label: "12th Score (%)", icon: "🔢", type: "number", placeholder: "88.0" },
  { key: "experience_months", label: "Experience (months)", icon: "💼", type: "number", placeholder: "6" },
  { key: "projects_count", label: "Projects Count", icon: "🚀", type: "number", placeholder: "4" },
  { key: "certifications_count", label: "Certifications", icon: "🏅", type: "number", placeholder: "2" },
];

function ScoreGauge({ score, label, size = "lg" }: { score: number; label: string; size?: "lg" | "sm" }) {
  const color = score >= 75 ? "#06d6a0" : score >= 50 ? "#ffbe0b" : "#f72585";
  const isLg = size === "lg";
  return (
    <div className="flex flex-col items-center">
      <div className={`relative ${isLg ? "w-36 h-36" : "w-24 h-24"}`}>
        <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="42" fill="none" stroke="#e5e5e5" strokeWidth="10" />
          <circle cx="50" cy="50" r="42" fill="none" stroke={color} strokeWidth="10"
            strokeDasharray={`${score * 2.64} 264`} strokeLinecap="square" />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className={`${isLg ? "text-3xl" : "text-xl"} font-black`}>{score}</span>
        </div>
      </div>
      <span className={`mt-2 font-bold text-gray-700 uppercase tracking-wide ${isLg ? "text-sm" : "text-xs"}`}>{label}</span>
    </div>
  );
}

export default function ResumeAnalysisPage() {
  const { token } = useAuth();
  const [analysis, setAnalysis] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  /* quick-add state */
  const [quickAddField, setQuickAddField] = useState<string | null>(null);
  const [quickAddValue, setQuickAddValue] = useState("");
  const [quickSaving, setQuickSaving] = useState(false);
  const [quickMsg, setQuickMsg] = useState("");

  const loadData = async () => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const [a, p] = await Promise.all([
        studentApi.resumeAnalysis(token).catch(() => null),
        studentApi.profile(token).catch(() => null),
      ]);
      setAnalysis(a);
      setProfile(p);
    } catch (err: any) {
      setError(err.message || "Failed to load");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [token]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !token) return;
    setUploading(true);
    setError("");
    try {
      await studentApi.uploadResume(token, file);
      await loadData();
    } catch (err: any) {
      setError(err.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  /* Quick-add a missing profile field */
  const handleQuickSave = async (field: string) => {
    if (!token || !quickAddValue.trim()) return;
    setQuickSaving(true);
    setQuickMsg("");
    try {
      const numFields = ["cgpa", "tenth_score", "twelfth_score", "experience_months", "projects_count", "certifications_count"];
      const val = numFields.includes(field) ? parseFloat(quickAddValue) : quickAddValue;
      await studentApi.updateProfile(token, { [field]: val });
      const p = await studentApi.profile(token);
      setProfile(p);
      setQuickAddField(null);
      setQuickAddValue("");
      setQuickMsg(`✅ ${field.replace(/_/g, " ")} updated!`);
      setTimeout(() => setQuickMsg(""), 3000);
    } catch (err: any) {
      setQuickMsg("❌ " + (err.message || "Save failed"));
    } finally {
      setQuickSaving(false);
    }
  };

  /* ── Compute missing items ── */
  const sectionScores = analysis?.section_scores || {};
  const missingSections = REQUIRED_SECTIONS.filter(
    (s) => (sectionScores[s.key]?.score ?? -1) < 25
  );
  const presentSections = REQUIRED_SECTIONS.filter(
    (s) => (sectionScores[s.key]?.score ?? -1) >= 25
  );

  const isFieldMissing = (key: string) => {
    if (!profile) return true;
    const v = profile[key];
    if (v === null || v === undefined || v === "") return true;
    if (typeof v === "number" && v === 0 && key !== "experience_months") return true;
    if (typeof v === "string" && !v.trim()) return true;
    return false;
  };
  const missingProfileFields = REQUIRED_PROFILE_FIELDS.filter((f) => isFieldMissing(f.key));
  const presentProfileFields = REQUIRED_PROFILE_FIELDS.filter((f) => !isFieldMissing(f.key));

  const totalChecks = REQUIRED_SECTIONS.length + REQUIRED_PROFILE_FIELDS.length;
  const passedChecks = presentSections.length + presentProfileFields.length;
  const completeness = analysis ? Math.round((passedChecks / totalChecks) * 100) : 0;

  /* ── Section labels for charts ── */
  const sectionLabels: Record<string, string> = {
    contact_info: "Contact", education: "Education", skills: "Skills",
    experience: "Experience", projects: "Projects", formatting: "Formatting",
  };
  const radarData = analysis?.section_scores
    ? Object.entries(analysis.section_scores).map(([key, val]: [string, any]) => ({
        section: sectionLabels[key] || key, score: val?.score ?? 0, fullMark: 100,
      }))
    : [];
  const sectionBarData = analysis?.section_scores
    ? Object.entries(analysis.section_scores).map(([key, val]: [string, any]) => ({
        name: sectionLabels[key] || key, score: val?.score ?? 0, feedback: val?.feedback || "",
      }))
    : [];
  const skillsPie = analysis?.extracted_skills
    ? [
        { name: "Technical", value: analysis.extracted_skills.technical?.length || 0 },
        { name: "Soft Skills", value: analysis.extracted_skills.soft?.length || 0 },
        { name: "Tools", value: analysis.extracted_skills.tools?.length || 0 },
      ].filter(d => d.value > 0)
    : [];
  const priorityColors: Record<string, string> = { high: "#f72585", medium: "#ffbe0b", low: "#06d6a0" };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin w-8 h-8 border-4 border-black border-t-[#4361ee]" />
    </div>
  );

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-black text-black uppercase">📄 Resume Analysis</h1>
          <p className="text-gray-600 mt-1 font-medium">AI-powered analysis — all required parameters are checked</p>
        </div>
        <div>
          <input type="file" ref={fileRef} accept=".pdf" className="hidden" onChange={handleUpload} aria-label="Upload resume PDF" />
          <button onClick={() => fileRef.current?.click()} disabled={uploading}
            className="px-6 py-2.5 text-sm font-bold text-white bg-[#f72585] border-3 border-black shadow-[4px_4px_0_#1a1a1a] hover:shadow-[6px_6px_0_#1a1a1a] hover:-translate-x-0.5 hover:-translate-y-0.5 transition-all disabled:opacity-50">
            {uploading ? "⏳ Analyzing..." : "📤 Upload Resume"}
          </button>
        </div>
      </div>

      {quickMsg && (
        <div className="p-3 text-sm font-bold bg-[#06d6a0]/20 border-2 border-[#06d6a0] text-emerald-800">{quickMsg}</div>
      )}

      {/* No resume state */}
      {error && !analysis && (
        <div className="bg-white border-3 border-black shadow-[6px_6px_0_#f72585] p-8 text-center">
          <div className="text-5xl mb-4">📄</div>
          <h2 className="text-xl font-black text-black mb-2">No Resume Found</h2>
          <p className="text-gray-600 mb-4">Upload a PDF resume to get AI-powered analysis with scores, ATS compatibility, and improvement tips.</p>
          <button onClick={() => fileRef.current?.click()}
            className="px-8 py-3 text-sm font-bold text-white bg-[#4361ee] border-3 border-black shadow-[4px_4px_0_#1a1a1a] hover:shadow-[6px_6px_0_#1a1a1a] transition-all">
            📤 Upload Resume PDF
          </button>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════
         ★  COMPLETENESS CHECKLIST — the key feature
         ══════════════════════════════════════════════════════════ */}
      {(analysis || profile) && (
        <div className="bg-white border-3 border-black shadow-[6px_6px_0_#f72585] p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-black text-black uppercase">✅ Resume & Profile Completeness</h2>
            <div className="flex items-center gap-3">
              <div className="w-32 bg-gray-200 h-4 border-2 border-black">
                <div className="h-full transition-all" style={{ width: `${completeness}%`, backgroundColor: completeness >= 80 ? "#06d6a0" : completeness >= 50 ? "#ffbe0b" : "#f72585" }} />
              </div>
              <span className="font-black text-lg">{completeness}%</span>
            </div>
          </div>
          <p className="text-sm text-gray-600 font-medium mb-5">
            {passedChecks}/{totalChecks} parameters present. <strong>Missing items reduce your AI prediction accuracy and placement chances.</strong>
          </p>

          {/* ── Missing Resume Sections ── */}
          {missingSections.length > 0 && (
            <div className="mb-5">
              <h3 className="text-sm font-black uppercase text-[#f72585] mb-3">❌ Missing in Resume — Add these sections</h3>
              <div className="space-y-2">
                {missingSections.map((s) => (
                  <div key={s.key} className="flex items-start gap-3 p-3 bg-[#f72585]/8 border-2 border-[#f72585]/40">
                    <span className="text-xl">{s.icon}</span>
                    <div className="flex-1">
                      <span className="font-black text-sm text-black">{s.label}</span>
                      <span className="ml-2 px-1.5 py-0.5 text-[10px] font-bold bg-[#f72585] text-white border border-black">MISSING</span>
                      <p className="text-xs text-gray-600 mt-0.5">💡 {s.tip}</p>
                    </div>
                    <button onClick={() => fileRef.current?.click()}
                      className="shrink-0 px-3 py-1.5 text-xs font-bold bg-[#f72585] text-white border-2 border-black shadow-[2px_2px_0_#1a1a1a] hover:shadow-[3px_3px_0_#1a1a1a] transition-all">
                      📤 Re-upload
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── Missing Profile Fields with Quick-Add ── */}
          {missingProfileFields.length > 0 && (
            <div className="mb-5">
              <h3 className="text-sm font-black uppercase text-[#ffbe0b] mb-3">⚠️ Missing in Profile — Add these now</h3>
              <div className="space-y-2">
                {missingProfileFields.map((f) => (
                  <div key={f.key} className="bg-[#ffbe0b]/10 border-2 border-[#ffbe0b]/50 p-3">
                    <div className="flex items-center gap-3">
                      <span className="text-lg">{f.icon}</span>
                      <div className="flex-1">
                        <span className="font-black text-sm text-black">{f.label}</span>
                        <span className="ml-2 px-1.5 py-0.5 text-[10px] font-bold bg-[#ffbe0b] text-black border border-black">NOT SET</span>
                      </div>
                      {quickAddField !== f.key ? (
                        <button onClick={() => { setQuickAddField(f.key); setQuickAddValue(""); }}
                          className="shrink-0 px-3 py-1.5 text-xs font-bold bg-[#4361ee] text-white border-2 border-black shadow-[2px_2px_0_#1a1a1a] hover:shadow-[3px_3px_0_#1a1a1a] transition-all">
                          ➕ Add Now
                        </button>
                      ) : (
                        <button onClick={() => setQuickAddField(null)}
                          className="shrink-0 px-3 py-1.5 text-xs font-bold bg-gray-300 text-black border-2 border-black">
                          ✕ Cancel
                        </button>
                      )}
                    </div>

                    {/* Inline Quick-Add Form */}
                    {quickAddField === f.key && (
                      <div className="mt-3 flex items-center gap-2">
                        <input
                          type={f.type}
                          step={f.type === "number" ? "0.01" : undefined}
                          value={quickAddValue}
                          onChange={(e) => setQuickAddValue(e.target.value)}
                          placeholder={f.placeholder}
                          autoFocus
                          className="flex-1 px-3 py-2 border-2 border-black shadow-[2px_2px_0_#1a1a1a] bg-white focus:shadow-[3px_3px_0_#4361ee] focus:border-[#4361ee] outline-none text-sm font-medium"
                          onKeyDown={(e) => e.key === "Enter" && handleQuickSave(f.key)}
                          aria-label={f.label}
                        />
                        <button
                          onClick={() => handleQuickSave(f.key)}
                          disabled={quickSaving || !quickAddValue.trim()}
                          className="px-4 py-2 text-xs font-bold bg-[#06d6a0] text-black border-2 border-black shadow-[2px_2px_0_#1a1a1a] hover:shadow-[3px_3px_0_#1a1a1a] transition-all disabled:opacity-50">
                          {quickSaving ? "⏳" : "✅ Save"}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <div className="mt-3 text-right">
                <Link href="/student/profile"
                  className="text-xs font-bold text-[#4361ee] underline underline-offset-2 hover:text-[#7209b7] transition-colors">
                  Or edit all fields on Profile page →
                </Link>
              </div>
            </div>
          )}

          {/* ── Present Items (collapsed checklist) ── */}
          {(presentSections.length > 0 || presentProfileFields.length > 0) && (
            <details className="group">
              <summary className="cursor-pointer text-sm font-black text-[#06d6a0] uppercase hover:underline">
                ✅ Present ({presentSections.length + presentProfileFields.length} items) — click to expand
              </summary>
              <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-2">
                {presentSections.map((s) => (
                  <div key={s.key} className="flex items-center gap-2 p-2 bg-[#06d6a0]/10 border border-[#06d6a0]/40">
                    <span className="text-green-600 font-black">✓</span>
                    <span className="text-xs font-bold text-gray-700">{s.icon} {s.label}</span>
                    <span className="text-xs text-gray-500 ml-auto">{sectionScores[s.key]?.score}/100</span>
                  </div>
                ))}
                {presentProfileFields.map((f) => (
                  <div key={f.key} className="flex items-center gap-2 p-2 bg-[#06d6a0]/10 border border-[#06d6a0]/40">
                    <span className="text-green-600 font-black">✓</span>
                    <span className="text-xs font-bold text-gray-700">{f.icon} {f.label}</span>
                    <span className="text-xs text-gray-500 ml-auto">
                      {typeof profile?.[f.key] === "string" ? (profile[f.key].length > 25 ? profile[f.key].substring(0, 25) + "…" : profile[f.key]) : profile?.[f.key]}
                    </span>
                  </div>
                ))}
              </div>
            </details>
          )}

          {/* All done state */}
          {missingSections.length === 0 && missingProfileFields.length === 0 && analysis && (
            <div className="flex items-center gap-3 p-4 bg-[#06d6a0]/15 border-2 border-[#06d6a0]">
              <span className="text-3xl">🎉</span>
              <div>
                <span className="font-black text-[#06d6a0] text-sm">All parameters present!</span>
                <p className="text-xs text-gray-600 mt-0.5">Your resume and profile have all required fields. AI predictions will be most accurate.</p>
              </div>
            </div>
          )}
        </div>
      )}

      {analysis && (
        <>
          {/* Score Overview */}
          <div className="bg-white border-3 border-black shadow-[6px_6px_0_#4361ee] p-8">
            <h2 className="text-lg font-black text-black uppercase mb-6">Score Overview</h2>
            <div className="flex flex-wrap justify-center gap-8 md:gap-12">
              <ScoreGauge score={analysis.overall_score} label="Overall Score" size="lg" />
              <ScoreGauge score={analysis.ats_score} label="ATS Score" size="lg" />
            </div>
            {analysis.summary && (
              <div className="mt-6 p-4 bg-[#4361ee]/10 border-2 border-[#4361ee]">
                <p className="text-sm text-gray-700 font-medium">{analysis.summary}</p>
              </div>
            )}
          </div>

          {/* Section Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {radarData.length >= 3 && (
              <div className="bg-white border-3 border-black shadow-[6px_6px_0_#7209b7] p-6">
                <h2 className="text-lg font-black text-black uppercase mb-4">📊 Section Radar</h2>
                <ResponsiveContainer width="100%" height={280}>
                  <RadarChart data={radarData}>
                    <PolarGrid stroke="#ddd" />
                    <PolarAngleAxis dataKey="section" tick={{ fontSize: 11, fontWeight: 700 }} />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 9 }} />
                    <Radar name="Score" dataKey="score" stroke="#4361ee" fill="#4361ee" fillOpacity={0.3} strokeWidth={2} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            )}
            <div className="bg-white border-3 border-black shadow-[6px_6px_0_#06d6a0] p-6">
              <h2 className="text-lg font-black text-black uppercase mb-4">📋 Section Scores</h2>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={sectionBarData} layout="vertical" barCategoryGap="18%">
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <YAxis dataKey="name" type="category" width={90} tick={{ fontSize: 11, fontWeight: 700 }} />
                  <Tooltip contentStyle={{ border: "2px solid #000", borderRadius: 0, boxShadow: "4px 4px 0 #000" }}
                    formatter={(v: any, _: any, props: any) => [`${v}/100 — ${props.payload.feedback}`, "Score"]} />
                  <Bar dataKey="score" stroke="#000" strokeWidth={1}>
                    {sectionBarData.map((_: any, i: number) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Section Detail Cards */}
          <div className="bg-white border-3 border-black shadow-[6px_6px_0_#1a1a1a] p-6">
            <h2 className="text-lg font-black text-black uppercase mb-4">🔍 Section Details</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {Object.entries(analysis.section_scores || {}).map(([key, val]: [string, any], i: number) => {
                const score = val?.score ?? 0;
                const color = score >= 75 ? "#06d6a0" : score >= 50 ? "#ffbe0b" : "#f72585";
                const isMissing = score < 25;
                return (
                  <div key={key} className={`bg-white border-2 border-black p-4 shadow-[3px_3px_0_#1a1a1a] ${isMissing ? "ring-2 ring-[#f72585]" : ""}`}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-black uppercase">{sectionLabels[key] || key}</span>
                      <div className="flex items-center gap-1.5">
                        {isMissing && <span className="px-1.5 py-0.5 text-[10px] font-bold bg-[#f72585] text-white border border-black">MISSING</span>}
                        <span className="text-lg font-black" style={{ color }}>{score}</span>
                      </div>
                    </div>
                    <div className="w-full bg-gray-200 h-3 border border-black mb-2">
                      <div className="h-full transition-all" style={{ width: `${score}%`, backgroundColor: color }} />
                    </div>
                    <p className="text-xs text-gray-600 font-medium">{val?.feedback || "No feedback"}</p>
                    {isMissing && (
                      <button onClick={() => fileRef.current?.click()}
                        className="mt-2 w-full py-1.5 text-xs font-bold bg-[#f72585]/15 text-[#f72585] border-2 border-[#f72585] hover:bg-[#f72585] hover:text-white transition-all">
                        ➕ Add to resume & re-upload
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Skills Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {skillsPie.length > 0 && (
              <div className="bg-white border-3 border-black shadow-[6px_6px_0_#ffbe0b] p-6">
                <h2 className="text-lg font-black text-black uppercase mb-4">🎯 Skills Distribution</h2>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={skillsPie} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70}
                      innerRadius={35} stroke="#000" strokeWidth={2} label={({ name, value }) => `${name}: ${value}`}>
                      {skillsPie.map((_: any, i: number) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ border: "2px solid #000", borderRadius: 0, boxShadow: "4px 4px 0 #000" }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
            <div className="bg-white border-3 border-black shadow-[6px_6px_0_#4361ee] p-6">
              <h2 className="text-sm font-black text-black uppercase mb-3">💻 Technical Skills</h2>
              <div className="flex flex-wrap gap-1.5">
                {(analysis.extracted_skills?.technical || []).map((s: string, i: number) => (
                  <span key={i} className="px-2.5 py-1 text-xs font-bold bg-[#4361ee]/15 text-[#4361ee] border-2 border-[#4361ee]">{s}</span>
                ))}
                {(!analysis.extracted_skills?.technical || analysis.extracted_skills.technical.length === 0) && (
                  <span className="text-xs text-gray-400">None detected — add skills to resume</span>
                )}
              </div>
              <h2 className="text-sm font-black text-black uppercase mt-4 mb-3">🤝 Soft Skills</h2>
              <div className="flex flex-wrap gap-1.5">
                {(analysis.extracted_skills?.soft || []).map((s: string, i: number) => (
                  <span key={i} className="px-2.5 py-1 text-xs font-bold bg-[#06d6a0]/15 text-[#06d6a0] border-2 border-[#06d6a0]">{s}</span>
                ))}
                {(!analysis.extracted_skills?.soft || analysis.extracted_skills.soft.length === 0) && (
                  <span className="text-xs text-gray-400">None detected</span>
                )}
              </div>
            </div>
            <div className="bg-white border-3 border-black shadow-[6px_6px_0_#f72585] p-6">
              <h2 className="text-sm font-black text-black uppercase mb-3">🛠️ Tools & Platforms</h2>
              <div className="flex flex-wrap gap-1.5">
                {(analysis.extracted_skills?.tools || []).map((s: string, i: number) => (
                  <span key={i} className="px-2.5 py-1 text-xs font-bold bg-[#f72585]/15 text-[#f72585] border-2 border-[#f72585]">{s}</span>
                ))}
                {(!analysis.extracted_skills?.tools || analysis.extracted_skills.tools.length === 0) && (
                  <span className="text-xs text-gray-400">None detected</span>
                )}
              </div>
              {analysis.keyword_density?.top_keywords?.length > 0 && (
                <>
                  <h2 className="text-sm font-black text-black uppercase mt-4 mb-3">🔑 Top Keywords</h2>
                  <div className="space-y-1.5">
                    {analysis.keyword_density.top_keywords.slice(0, 6).map((k: any, i: number) => (
                      <div key={i} className="flex items-center justify-between text-xs">
                        <span className="font-bold text-gray-700">{k.word}</span>
                        <span className="font-bold text-[#7209b7]">×{k.count}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Strengths & Weaknesses */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white border-3 border-black shadow-[6px_6px_0_#06d6a0] p-6">
              <h2 className="text-lg font-black text-[#06d6a0] uppercase mb-4">✅ Strengths</h2>
              <div className="space-y-2">
                {(analysis.strengths || []).map((s: string, i: number) => (
                  <div key={i} className="flex items-start gap-2 p-2 bg-[#06d6a0]/10 border-2 border-[#06d6a0]">
                    <span className="text-[#06d6a0] font-black">✓</span>
                    <span className="text-sm font-medium text-gray-700">{s}</span>
                  </div>
                ))}
                {(!analysis.strengths || analysis.strengths.length === 0) && (
                  <p className="text-sm text-gray-400">No strengths identified</p>
                )}
              </div>
            </div>
            <div className="bg-white border-3 border-black shadow-[6px_6px_0_#f72585] p-6">
              <h2 className="text-lg font-black text-[#f72585] uppercase mb-4">⚠️ Weaknesses</h2>
              <div className="space-y-2">
                {(analysis.weaknesses || []).map((s: string, i: number) => (
                  <div key={i} className="flex items-start gap-2 p-2 bg-[#f72585]/10 border-2 border-[#f72585]">
                    <span className="text-[#f72585] font-black">!</span>
                    <span className="text-sm font-medium text-gray-700">{s}</span>
                  </div>
                ))}
                {(!analysis.weaknesses || analysis.weaknesses.length === 0) && (
                  <p className="text-sm text-gray-400">No weaknesses identified</p>
                )}
              </div>
            </div>
          </div>

          {/* ATS Issues */}
          {analysis.ats_issues && analysis.ats_issues.length > 0 && (
            <div className="bg-white border-3 border-black shadow-[6px_6px_0_#ffbe0b] p-6">
              <h2 className="text-lg font-black text-black uppercase mb-4">🤖 ATS Compatibility Issues</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {analysis.ats_issues.map((issue: string, i: number) => (
                  <div key={i} className="flex items-start gap-2 p-3 bg-[#ffbe0b]/10 border-2 border-[#ffbe0b]">
                    <span className="text-[#fb5607] font-black text-lg">⚡</span>
                    <span className="text-sm font-medium text-gray-700">{issue}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Improvement Tips */}
          {analysis.improvement_tips && analysis.improvement_tips.length > 0 && (
            <div className="bg-white border-3 border-black shadow-[6px_6px_0_#7209b7] p-6">
              <h2 className="text-lg font-black text-black uppercase mb-4">💡 Improvement Tips</h2>
              <div className="space-y-3">
                {analysis.improvement_tips.map((tip: any, i: number) => (
                  <div key={i} className="flex items-start gap-4 p-4 bg-white border-2 border-black shadow-[3px_3px_0_#1a1a1a]">
                    <div className="shrink-0">
                      <span className="px-2.5 py-1 text-xs font-bold text-white border-2 border-black uppercase"
                        style={{ backgroundColor: priorityColors[tip.priority] || "#ffbe0b" }}>
                        {tip.priority}
                      </span>
                    </div>
                    <div>
                      <div className="text-sm font-black text-black">{tip.area}</div>
                      <div className="text-sm text-gray-600 font-medium mt-0.5">{tip.tip}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
