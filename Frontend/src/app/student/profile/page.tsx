"use client";
import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/lib/auth";
import { studentApi } from "@/lib/api";

export default function StudentProfilePage() {
  const { user, token } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [uploading, setUploading] = useState(false);
  const [resumeAnalysis, setResumeAnalysis] = useState<any>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({
    cgpa: "", gpa_scale: "10", branch: "", degree: "", skills: "",
    bio: "", resume_text: "", experience_months: "0",
    tenth_score: "", twelfth_score: "", projects_count: "0", certifications_count: "0"
  });

  useEffect(() => {
    if (!token) return;
    studentApi.profile(token).then((p: any) => {
      if (p) {
        setProfile(p);
        setForm({
          cgpa: String(p.cgpa || ""),
          gpa_scale: String(p.gpa_scale || "10"),
          branch: p.branch || "",
          degree: p.degree || "",
          skills: p.skills || "",
          bio: p.bio || "",
          resume_text: p.resume_text || "",
          experience_months: String(p.experience_months || "0"),
          tenth_score: String(p.tenth_score || ""),
          twelfth_score: String(p.twelfth_score || ""),
          projects_count: String(p.projects_count || "0"),
          certifications_count: String(p.certifications_count || "0"),
        });
      }
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [token]);

  const set = (field: string, value: string) => setForm(p => ({ ...p, [field]: value }));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    setMsg("");
    try {
      const data: any = {
        ...form,
        cgpa: form.cgpa ? parseFloat(form.cgpa) : null,
        gpa_scale: parseFloat(form.gpa_scale),
        experience_months: parseInt(form.experience_months),
        tenth_score: form.tenth_score ? parseFloat(form.tenth_score) : null,
        twelfth_score: form.twelfth_score ? parseFloat(form.twelfth_score) : null,
        projects_count: parseInt(form.projects_count),
        certifications_count: parseInt(form.certifications_count),
      };
      const updated = await studentApi.updateProfile(token, data);
      setProfile(updated);
      setMsg("Profile saved successfully!");
      setTimeout(() => setMsg(""), 3000);
    } catch (err: any) {
      setMsg("Error: " + (err.message || "Failed to save"));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin w-8 h-8 border-4 border-black border-t-[#4361ee]" /></div>;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-black text-black">My Profile</h1>
        <p className="text-gray-600 mt-1">Keep your profile updated for better AI recommendations</p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {msg && <div className={`p-3 text-sm ${msg.startsWith("Error") ? "bg-[#f72585]/20 border border-[#f72585] text-red-700" : "bg-[#06d6a0]/20 border border-[#06d6a0] text-emerald-700"}`}>{msg}</div>}

        {/* Academic Info */}
        <div className="bg-white border-2 border-black p-6 shadow-[6px_6px_0_#1a1a1a]">
          <h2 className="text-lg font-black text-black uppercase mb-4">Academic Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1.5">CGPA</label>
              <input type="number" step="0.01" value={form.cgpa} onChange={e => set("cgpa", e.target.value)} placeholder="8.5" className="w-full px-4 py-2.5 border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-white focus:shadow-[5px_5px_0_#4361ee] focus:border-[#4361ee] outline-none text-sm" />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1.5">GPA Scale</label>
              <select value={form.gpa_scale} onChange={e => set("gpa_scale", e.target.value)} aria-label="GPA Scale" className="w-full px-4 py-2.5 border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-white focus:shadow-[5px_5px_0_#4361ee] focus:border-[#4361ee] outline-none text-sm">
                <option value="10">10</option>
                <option value="4">4</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1.5">Branch</label>
              <input type="text" value={form.branch} onChange={e => set("branch", e.target.value)} placeholder="Computer Science" className="w-full px-4 py-2.5 border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-white focus:shadow-[5px_5px_0_#4361ee] focus:border-[#4361ee] outline-none text-sm" />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1.5">Degree</label>
              <input type="text" value={form.degree} onChange={e => set("degree", e.target.value)} placeholder="B.Tech" className="w-full px-4 py-2.5 border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-white focus:shadow-[5px_5px_0_#4361ee] focus:border-[#4361ee] outline-none text-sm" />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1.5">10th Score (%)</label>
              <input type="number" step="0.1" value={form.tenth_score} onChange={e => set("tenth_score", e.target.value)} placeholder="92.5" className="w-full px-4 py-2.5 border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-white focus:shadow-[5px_5px_0_#4361ee] focus:border-[#4361ee] outline-none text-sm" />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1.5">12th Score (%)</label>
              <input type="number" step="0.1" value={form.twelfth_score} onChange={e => set("twelfth_score", e.target.value)} placeholder="88.0" className="w-full px-4 py-2.5 border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-white focus:shadow-[5px_5px_0_#4361ee] focus:border-[#4361ee] outline-none text-sm" />
            </div>
          </div>
        </div>

        {/* Skills & Experience */}
        <div className="bg-white border-2 border-black p-6 shadow-[6px_6px_0_#1a1a1a]">
          <h2 className="text-lg font-black text-black uppercase mb-4">Skills & Experience</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1.5">Skills (comma separated)</label>
              <input type="text" value={form.skills} onChange={e => set("skills", e.target.value)} placeholder="Python, React, Machine Learning, SQL" className="w-full px-4 py-2.5 border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-white focus:shadow-[5px_5px_0_#4361ee] focus:border-[#4361ee] outline-none text-sm" />
              {form.skills && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {form.skills.split(",").map((s, i) => s.trim() && (
                    <span key={i} className="px-2.5 py-1 text-xs bg-[#ffbe0b] text-[#4361ee] font-medium">{s.trim()}</span>
                  ))}
                </div>
              )}
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1.5">Bio</label>
              <textarea value={form.bio} onChange={e => set("bio", e.target.value)} rows={3} placeholder="Brief about yourself..." className="w-full px-4 py-2.5 border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-white focus:shadow-[5px_5px_0_#4361ee] focus:border-[#4361ee] outline-none text-sm resize-none" />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1.5">Experience (months)</label>
                <input type="number" value={form.experience_months} onChange={e => set("experience_months", e.target.value)} aria-label="Experience in months" className="w-full px-4 py-2.5 border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-white focus:shadow-[5px_5px_0_#4361ee] focus:border-[#4361ee] outline-none text-sm" />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1.5">Projects</label>
                <input type="number" value={form.projects_count} onChange={e => set("projects_count", e.target.value)} aria-label="Projects count" className="w-full px-4 py-2.5 border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-white focus:shadow-[5px_5px_0_#4361ee] focus:border-[#4361ee] outline-none text-sm" />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1.5">Certifications</label>
                <input type="number" value={form.certifications_count} onChange={e => set("certifications_count", e.target.value)} aria-label="Certifications count" className="w-full px-4 py-2.5 border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-white focus:shadow-[5px_5px_0_#4361ee] focus:border-[#4361ee] outline-none text-sm" />
              </div>
            </div>
          </div>
        </div>

        {/* Resume Upload + AI Analysis */}
        <div className="bg-white border-2 border-black p-6 shadow-[6px_6px_0_#1a1a1a]">
          <h2 className="text-lg font-black text-black uppercase mb-4">📄 Resume</h2>
          
          {/* PDF Upload */}
          <div className="mb-4">
            <input type="file" ref={fileRef} accept=".pdf" className="hidden" aria-label="Upload resume PDF" onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file || !token) return;
              setUploading(true);
              setMsg("");
              try {
                const result = await studentApi.uploadResume(token, file);
                setResumeAnalysis(result.analysis);
                // Refresh profile to get extracted text
                const p = await studentApi.profile(token);
                setProfile(p);
                set("resume_text", p.resume_text || "");
                if (result.analysis?.extracted_skills?.length && !form.skills) {
                  set("skills", result.analysis.extracted_skills.join(", "));
                }
                setMsg("Resume uploaded and analyzed successfully!");
                setTimeout(() => setMsg(""), 5000);
              } catch (err: any) {
                setMsg("Error: " + (err.message || "Upload failed"));
              } finally {
                setUploading(false);
              }
            }} />
            <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} className="px-6 py-2.5 text-sm font-bold text-white bg-[#f72585] border-2 border-black shadow-[4px_4px_0_#1a1a1a] hover:shadow-[6px_6px_0_#1a1a1a] hover:-translate-x-0.5 hover:-translate-y-0.5 transition-all disabled:opacity-50">
              {uploading ? "⏳ Analyzing..." : "📤 Upload Resume PDF"}
            </button>
            <span className="text-xs text-gray-500 ml-3">PDF files only, max 5 MB — AI will extract & analyze</span>
          </div>

          {/* AI Analysis Results */}
          {resumeAnalysis && (
            <div className="mb-4 p-4 bg-[#4361ee]/5 border-2 border-[#4361ee]">
              <h3 className="font-bold text-[#4361ee] text-sm mb-2">🤖 AI Resume Analysis</h3>
              {resumeAnalysis.summary && <p className="text-sm text-gray-700 mb-3">{resumeAnalysis.summary}</p>}
              {resumeAnalysis.extracted_skills?.length > 0 && (
                <div className="mb-2">
                  <span className="text-xs font-bold text-gray-600">Detected Skills:</span>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {resumeAnalysis.extracted_skills.map((s: string, i: number) => (
                      <span key={i} className="px-2 py-0.5 text-xs bg-[#06d6a0] text-black border border-black font-medium">{s}</span>
                    ))}
                  </div>
                </div>
              )}
              {resumeAnalysis.strengths?.length > 0 && (
                <div className="mb-2">
                  <span className="text-xs font-bold text-[#06d6a0]">Strengths:</span>
                  <ul className="text-xs text-gray-600 mt-1 list-disc list-inside">
                    {resumeAnalysis.strengths.map((s: string, i: number) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
              )}
              {resumeAnalysis.weaknesses?.length > 0 && (
                <div>
                  <span className="text-xs font-bold text-[#f72585]">Areas to Improve:</span>
                  <ul className="text-xs text-gray-600 mt-1 list-disc list-inside">
                    {resumeAnalysis.weaknesses.map((s: string, i: number) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
              )}
            </div>
          )}

          <textarea value={form.resume_text} onChange={e => set("resume_text", e.target.value)} rows={6} placeholder="Upload a PDF above or paste your resume content here. Used for AI scoring against job descriptions." className="w-full px-4 py-2.5 border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-white focus:shadow-[5px_5px_0_#4361ee] focus:border-[#4361ee] outline-none text-sm resize-none" />
          {form.resume_text && <p className="text-xs text-gray-500 mt-1">{form.resume_text.length} characters stored</p>}
        </div>

        <button type="submit" disabled={saving} className="w-full py-3 text-sm font-bold text-white bg-[#4361ee] shadow-[4px_4px_0_#1a1a1a] transition-all disabled:opacity-50">
          {saving ? "Saving..." : "Save Profile"}
        </button>
      </form>
    </div>
  );
}
