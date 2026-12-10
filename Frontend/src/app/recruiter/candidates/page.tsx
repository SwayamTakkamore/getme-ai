"use client";
import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/lib/auth";
import { DashboardLayout } from "@/components/sidebar";
import { campaignApi, recruiterApi } from "@/lib/api";

const FIT_COLORS: Record<string, string> = {
  "Strong Fit": "bg-[#06d6a0] text-black",
  "Good Fit": "bg-[#4361ee] text-white",
  "Average": "bg-[#ffbe0b] text-black",
  "Weak Fit": "bg-[#f72585] text-white",
  "Needs Review": "bg-gray-200 text-gray-600",
};

export default function CandidateScoringPage() {
  const { token } = useAuth();
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [selectedCampaign, setSelectedCampaign] = useState<number | null>(null);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [expandedCandidate, setExpandedCandidate] = useState<number | null>(null);

  useEffect(() => {
    if (token) campaignApi.list(token).then(c => setCampaigns(Array.isArray(c) ? c : [])).catch(() => {});
  }, [token]);

  const loadScores = useCallback(async (id: number) => {
    if (!token) return;
    setLoading(true);
    setData(null);
    try {
      const result = await recruiterApi.candidateScores(token, id);
      setData(result);
    } catch (err: any) {
      alert(err.message || "Failed to load scores");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (selectedCampaign) loadScores(selectedCampaign);
  }, [selectedCampaign, loadScores]);

  const filtered = data?.candidates?.filter((c: any) =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.email.toLowerCase().includes(search.toLowerCase()) ||
    c.branch.toLowerCase().includes(search.toLowerCase())
  ) || [];

  const scoreBarColor = (score: number) => {
    if (score >= 80) return "bg-[#06d6a0]";
    if (score >= 60) return "bg-[#4361ee]";
    if (score >= 40) return "bg-[#ffbe0b]";
    return "bg-[#f72585]";
  };

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-[#4361ee] border-3 border-black p-6 shadow-[6px_6px_0_#1a1a1a]">
          <h1 className="text-2xl font-black text-white">🎯 AI Candidate Scoring</h1>
          <p className="text-sm text-white/80 mt-1">View AI-powered scores, block-level breakdowns, and fit analysis</p>
        </div>

        {/* Campaign selector */}
        <div className="bg-white border-3 border-black p-4 shadow-[6px_6px_0_#1a1a1a] flex flex-wrap items-center gap-4">
          <label className="text-sm font-black text-black">Select Campaign:</label>
          <select value={selectedCampaign || ""} onChange={e => setSelectedCampaign(Number(e.target.value) || null)} className="flex-1 min-w-[200px] px-4 py-2 border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-white text-sm font-bold text-black">
            <option value="">— Choose a campaign —</option>
            {campaigns.map((c: any) => (
              <option key={c.id} value={c.id}>{c.company_name} — {c.role_title}</option>
            ))}
          </select>
          {data && (
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="🔍 Search candidates..." className="px-4 py-2 border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-white text-sm font-bold text-black w-64" />
          )}
        </div>

        {loading && (
          <div className="flex items-center justify-center h-40">
            <div className="animate-spin w-8 h-8 border-4 border-black border-t-[#4361ee]" />
          </div>
        )}

        {!selectedCampaign && !loading && (
          <div className="bg-white border-3 border-black p-12 shadow-[6px_6px_0_#1a1a1a] text-center">
            <div className="text-5xl mb-3">📊</div>
            <p className="text-sm font-bold text-gray-500">Select a campaign to view candidate scores</p>
          </div>
        )}

        {data && !loading && (
          <>
            {/* Summary Row */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: "Total Candidates", value: data.total_candidates, color: "bg-[#4361ee]" },
                { label: "Pipeline Blocks", value: data.blocks?.length || 0, color: "bg-[#7209b7]" },
                { label: "Strong Fits", value: data.candidates?.filter((c: any) => c.fit_label === "Strong Fit").length || 0, color: "bg-[#06d6a0]" },
                { label: "Avg Score", value: data.candidates?.length ? Math.round(data.candidates.reduce((s: number, c: any) => s + (c.final_score || 0), 0) / data.candidates.length) : 0, color: "bg-[#ffbe0b]" },
              ].map(card => (
                <div key={card.label} className={`${card.color} border-3 border-black p-4 shadow-[6px_6px_0_#1a1a1a]`}>
                  <div className="text-2xl font-black text-white">{card.value}</div>
                  <div className="text-xs font-bold text-white/80 uppercase">{card.label}</div>
                </div>
              ))}
            </div>

            {/* Candidate List */}
            <div className="space-y-3">
              {filtered.length === 0 ? (
                <div className="bg-white border-3 border-black p-8 shadow-[6px_6px_0_#1a1a1a] text-center text-gray-500 text-sm font-bold">No candidates found</div>
              ) : filtered.map((c: any) => (
                <div key={c.application_id} className="bg-white border-2 border-black shadow-[6px_6px_0_#1a1a1a] overflow-hidden">
                  {/* Candidate Row */}
                  <button onClick={() => setExpandedCandidate(expandedCandidate === c.application_id ? null : c.application_id)} className="w-full text-left p-4 flex items-center gap-4 hover:bg-gray-50 transition-colors">
                    <div className="w-10 h-10 bg-[#4361ee] border-2 border-black shadow-[2px_2px_0_#1a1a1a] flex items-center justify-center text-white font-black text-sm flex-shrink-0">
                      #{c.rank}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-black text-black text-sm">{c.name}</div>
                      <div className="text-xs text-gray-500">{c.email} • {c.branch} • CGPA: {c.cgpa}</div>
                    </div>
                    {/* Score bar */}
                    <div className="w-32 flex-shrink-0">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-bold text-gray-500">Score</span>
                        <span className="text-xs font-black text-black">{c.final_score?.toFixed(1) || 0}</span>
                      </div>
                      <div className="w-full h-2 bg-gray-200 border border-black">
                        <div className={`h-full ${scoreBarColor(c.final_score || 0)}`} style={{ width: `${Math.min(c.final_score || 0, 100)}%` }} />
                      </div>
                    </div>
                    <span className={`px-3 py-1 text-xs font-black border-2 border-black ${FIT_COLORS[c.fit_label] || FIT_COLORS["Needs Review"]}`}>
                      {c.fit_label || "N/A"}
                    </span>
                    <span className={`px-3 py-1 text-xs font-bold border-2 border-black ${c.status === "selected" ? "bg-[#06d6a0]" : c.status === "rejected" ? "bg-[#f72585] text-white" : "bg-white"}`}>
                      {c.status}
                    </span>
                    <span className="text-gray-400">{expandedCandidate === c.application_id ? "▲" : "▼"}</span>
                  </button>

                  {/* Expanded block scores */}
                  {expandedCandidate === c.application_id && (
                    <div className="border-t-2 border-black bg-[#f0e6d3] p-4 space-y-3">
                      {c.ai_insight && (
                        <div className="bg-white border-2 border-black p-3 shadow-[3px_3px_0_#1a1a1a]">
                          <span className="text-xs font-black text-[#7209b7] uppercase">AI Insight:</span>
                          <p className="text-sm text-gray-700 mt-1">{c.ai_insight}</p>
                        </div>
                      )}
                      <div className="text-xs font-black text-gray-600 uppercase">Block-Level Scores</div>
                      {data.blocks?.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                          {data.blocks.map((blk: any) => {
                            const bs = c.block_scores?.[blk.id];
                            return (
                              <div key={blk.id} className="bg-white border-2 border-black p-3 shadow-[3px_3px_0_#1a1a1a]">
                                <div className="text-xs font-black text-black">{blk.name}</div>
                                <div className="text-[10px] text-gray-500">Weight: {blk.weight}%</div>
                                {bs ? (
                                  <div className="mt-2 space-y-1">
                                    <div className="flex justify-between text-xs">
                                      <span>AI: <strong>{bs.ai_score?.toFixed(1)}</strong></span>
                                      <span>Manual: <strong>{bs.manual_score?.toFixed(1)}</strong></span>
                                      <span className="text-[#4361ee] font-black">Blend: {bs.blended_score?.toFixed(1)}</span>
                                    </div>
                                    <div className="w-full h-1.5 bg-gray-200 border border-black">
                                      <div className={`h-full ${scoreBarColor(bs.blended_score || 0)}`} style={{ width: `${Math.min(bs.blended_score || 0, 100)}%` }} />
                                    </div>
                                  </div>
                                ) : (
                                  <div className="mt-2 text-xs text-gray-400 italic">Not scored yet</div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="text-xs text-gray-400">No pipeline blocks configured</p>
                      )}
                      {c.skills && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {c.skills.split(",").map((s: string, i: number) => (
                            <span key={i} className="px-2 py-0.5 text-[10px] font-bold bg-[#ffbe0b] border border-black">{s.trim()}</span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
