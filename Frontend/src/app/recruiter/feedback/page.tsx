"use client";
import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/lib/auth";
import { DashboardLayout } from "@/components/sidebar";
import { campaignApi, applicationApi, blockApi, recruiterApi } from "@/lib/api";

export default function InterviewFeedbackPage() {
  const { token } = useAuth();
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [selectedCampaign, setSelectedCampaign] = useState<number | null>(null);
  const [applications, setApplications] = useState<any[]>([]);
  const [blocks, setBlocks] = useState<any[]>([]);
  const [selectedApp, setSelectedApp] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [feedback, setFeedback] = useState({
    block_instance_id: "" as string | number,
    communication: 70,
    technical: 70,
    problem_solving: 70,
    cultural_fit: 70,
    overall_impression: "",
    strengths: "",
    weaknesses: "",
    recommendation: "neutral",
    notes: "",
  });

  useEffect(() => {
    if (token) campaignApi.list(token).then(c => setCampaigns(Array.isArray(c) ? c : [])).catch(() => {});
  }, [token]);

  const loadCampaignData = useCallback(async (id: number) => {
    if (!token) return;
    setLoading(true);
    try {
      const [apps, blks] = await Promise.all([
        applicationApi.listForCampaign(token, id),
        blockApi.list(token, id),
      ]);
      setApplications(Array.isArray(apps) ? apps : []);
      setBlocks(Array.isArray(blks) ? blks : []);
    } catch { /* ignore */ }
    setLoading(false);
  }, [token]);

  useEffect(() => {
    if (selectedCampaign) {
      loadCampaignData(selectedCampaign);
      setSelectedApp(null);
      setSuccess(false);
    }
  }, [selectedCampaign, loadCampaignData]);

  const handleSubmit = async () => {
    if (!selectedApp || !token) return;
    setSubmitting(true);
    setSuccess(false);
    try {
      await recruiterApi.interviewFeedback(token, {
        application_id: selectedApp.id,
        block_instance_id: feedback.block_instance_id || null,
        ...feedback,
      });
      setSuccess(true);
      setFeedback({ block_instance_id: "", communication: 70, technical: 70, problem_solving: 70, cultural_fit: 70, overall_impression: "", strengths: "", weaknesses: "", recommendation: "neutral", notes: "" });
    } catch (err: any) {
      alert(err.message || "Failed to submit feedback");
    } finally {
      setSubmitting(false);
    }
  };

  const avg = Math.round((feedback.communication + feedback.technical + feedback.problem_solving + feedback.cultural_fit) / 4);
  const sliderCls = "w-full accent-[#4361ee] h-2 bg-gray-200 rounded appearance-none";
  const inputCls = "w-full px-4 py-3 border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-white text-sm font-bold text-black focus:outline-none transition-all";

  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-[#f72585] border-3 border-black p-6 shadow-[6px_6px_0_#1a1a1a]">
          <h1 className="text-2xl font-black text-white">💬 Interview Feedback</h1>
          <p className="text-sm text-white/80 mt-1">Provide structured interview feedback for candidates</p>
        </div>

        {/* Campaign & Candidate Selection */}
        <div className="bg-white border-3 border-black p-4 shadow-[6px_6px_0_#1a1a1a] space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-black text-gray-700 mb-1 uppercase">Campaign</label>
              <select value={selectedCampaign || ""} onChange={e => setSelectedCampaign(Number(e.target.value) || null)} className={inputCls}>
                <option value="">— Select campaign —</option>
                {campaigns.map((c: any) => <option key={c.id} value={c.id}>{c.company_name} — {c.role_title}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-black text-gray-700 mb-1 uppercase">Candidate</label>
              <select value={selectedApp?.id || ""} onChange={e => { const a = applications.find((x: any) => x.id === Number(e.target.value)); setSelectedApp(a || null); setSuccess(false); }} disabled={!selectedCampaign} className={inputCls}>
                <option value="">— Select candidate —</option>
                {applications.map((a: any) => <option key={a.id} value={a.id}>{a.student_name || `Student #${a.user_id}`} ({a.status})</option>)}
              </select>
            </div>
          </div>
        </div>

        {loading && <div className="flex items-center justify-center h-20"><div className="animate-spin w-6 h-6 border-4 border-black border-t-[#4361ee]" /></div>}

        {selectedApp && !loading && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Feedback Form */}
            <div className="lg:col-span-2 bg-white border-3 border-black p-6 shadow-[6px_6px_0_#1a1a1a] space-y-5">
              <h2 className="text-lg font-black text-black border-b-2 border-black pb-2">
                Feedback for {selectedApp.student_name || `#${selectedApp.user_id}`}
              </h2>

              {/* Block selector */}
              {blocks.length > 0 && (
                <div>
                  <label className="block text-xs font-black text-gray-700 mb-1 uppercase">Pipeline Round</label>
                  <select value={feedback.block_instance_id} onChange={e => setFeedback(p => ({ ...p, block_instance_id: Number(e.target.value) || "" }))} className={inputCls}>
                    <option value="">— General feedback —</option>
                    {blocks.map((b: any) => <option key={b.id} value={b.id}>{b.display_name}</option>)}
                  </select>
                </div>
              )}

              {/* Sliders */}
              {[
                { key: "communication", label: "Communication", emoji: "🗣", color: "#4361ee" },
                { key: "technical", label: "Technical Knowledge", emoji: "💻", color: "#7209b7" },
                { key: "problem_solving", label: "Problem Solving", emoji: "🧩", color: "#06d6a0" },
                { key: "cultural_fit", label: "Cultural Fit", emoji: "🤝", color: "#ffbe0b" },
              ].map(s => (
                <div key={s.key}>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-sm font-black text-black">{s.emoji} {s.label}</label>
                    <span className="text-sm font-black" style={{ color: s.color }}>{(feedback as any)[s.key]}/100</span>
                  </div>
                  <input type="range" min={0} max={100} value={(feedback as any)[s.key]} onChange={e => setFeedback(p => ({ ...p, [s.key]: Number(e.target.value) }))} className={sliderCls} />
                </div>
              ))}

              {/* Text fields */}
              <div>
                <label className="block text-xs font-black text-gray-700 mb-1 uppercase">Overall Impression</label>
                <textarea value={feedback.overall_impression} onChange={e => setFeedback(p => ({ ...p, overall_impression: e.target.value }))} rows={2} placeholder="How did the candidate perform overall?" className={inputCls} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-black text-gray-700 mb-1 uppercase">Strengths</label>
                  <textarea value={feedback.strengths} onChange={e => setFeedback(p => ({ ...p, strengths: e.target.value }))} rows={2} placeholder="Key strengths observed..." className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-black text-gray-700 mb-1 uppercase">Areas for Improvement</label>
                  <textarea value={feedback.weaknesses} onChange={e => setFeedback(p => ({ ...p, weaknesses: e.target.value }))} rows={2} placeholder="Areas to improve..." className={inputCls} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-black text-gray-700 mb-1 uppercase">Recommendation</label>
                  <select value={feedback.recommendation} onChange={e => setFeedback(p => ({ ...p, recommendation: e.target.value }))} className={inputCls}>
                    <option value="strong_hire">👍 Strong Hire</option>
                    <option value="hire">✅ Hire</option>
                    <option value="neutral">➖ Neutral</option>
                    <option value="no_hire">❌ No Hire</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-black text-gray-700 mb-1 uppercase">Additional Notes</label>
                  <textarea value={feedback.notes} onChange={e => setFeedback(p => ({ ...p, notes: e.target.value }))} rows={2} placeholder="Any other notes..." className={inputCls} />
                </div>
              </div>

              <button onClick={handleSubmit} disabled={submitting} className="w-full py-3 text-sm font-black text-white bg-[#4361ee] border-2 border-black shadow-[4px_4px_0_#1a1a1a] hover:shadow-[2px_2px_0_#1a1a1a] hover:translate-x-[2px] hover:translate-y-[2px] transition-all disabled:opacity-50">
                {submitting ? "Submitting..." : "📤 Submit Feedback"}
              </button>

              {success && (
                <div className="bg-[#06d6a0] border-2 border-black p-3 shadow-[3px_3px_0_#1a1a1a] text-center text-sm font-black text-black">
                  ✅ Feedback submitted successfully!
                </div>
              )}
            </div>

            {/* Score Preview */}
            <div className="bg-white border-3 border-black p-5 shadow-[6px_6px_0_#1a1a1a] space-y-4 h-fit">
              <h3 className="text-sm font-black text-black border-b-2 border-black pb-2 uppercase">Score Preview</h3>
              <div className="text-center">
                <div className={`text-4xl font-black ${avg >= 70 ? "text-[#06d6a0]" : avg >= 50 ? "text-[#ffbe0b]" : "text-[#f72585]"}`}>{avg}</div>
                <div className="text-xs text-gray-500 font-bold">Average Score</div>
              </div>
              <div className="space-y-2">
                {[
                  { label: "Communication", value: feedback.communication, color: "#4361ee" },
                  { label: "Technical", value: feedback.technical, color: "#7209b7" },
                  { label: "Problem Solving", value: feedback.problem_solving, color: "#06d6a0" },
                  { label: "Cultural Fit", value: feedback.cultural_fit, color: "#ffbe0b" },
                ].map(item => (
                  <div key={item.label}>
                    <div className="flex justify-between text-xs font-bold text-gray-600 mb-0.5">
                      <span>{item.label}</span>
                      <span>{item.value}</span>
                    </div>
                    <div className="w-full h-2 bg-gray-200 border border-black">
                      <div style={{ width: `${item.value}%`, backgroundColor: item.color }} className="h-full transition-all" />
                    </div>
                  </div>
                ))}
              </div>
              <div className="pt-2 border-t-2 border-black">
                <div className="text-xs font-black text-gray-500 uppercase mb-1">Recommendation</div>
                <div className={`text-sm font-black ${feedback.recommendation === "strong_hire" || feedback.recommendation === "hire" ? "text-[#06d6a0]" : feedback.recommendation === "no_hire" ? "text-[#f72585]" : "text-gray-500"}`}>
                  {feedback.recommendation === "strong_hire" ? "👍 Strong Hire" : feedback.recommendation === "hire" ? "✅ Hire" : feedback.recommendation === "no_hire" ? "❌ No Hire" : "➖ Neutral"}
                </div>
              </div>
            </div>
          </div>
        )}

        {!selectedApp && !loading && selectedCampaign && (
          <div className="bg-white border-3 border-black p-12 shadow-[6px_6px_0_#1a1a1a] text-center">
            <div className="text-5xl mb-3">👆</div>
            <p className="text-sm font-bold text-gray-500">Select a candidate above to start providing feedback</p>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
