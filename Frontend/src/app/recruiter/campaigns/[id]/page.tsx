"use client";
import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/lib/auth";
import { useParams } from "next/navigation";
import { campaignApi, blockApi, applicationApi, leaderboardApi, assessmentApi, interviewApi } from "@/lib/api";

type Tab = "pipeline" | "applications" | "leaderboard" | "assessments" | "interviews";

export default function CampaignDetailPage() {
  const { token } = useAuth();
  const params = useParams();
  const campaignId = Number(params.id);
  const [campaign, setCampaign] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>("pipeline");

  useEffect(() => {
    if (!token || !campaignId) return;
    campaignApi.get(token, campaignId).then(c => {
      setCampaign(c);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [token, campaignId]);

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin w-8 h-8 border-4 border-black border-t-[#4361ee]" /></div>;
  if (!campaign) return <div className="text-center py-16 text-gray-500">Campaign not found</div>;

  const tabs: { key: Tab; label: string; icon: string }[] = [
    { key: "pipeline", label: "Pipeline", icon: "🧩" },
    { key: "applications", label: "Applications", icon: "👥" },
    { key: "leaderboard", label: "Leaderboard", icon: "🏆" },
    { key: "assessments", label: "Assessments", icon: "📝" },
    { key: "interviews", label: "Interviews", icon: "📅" },
  ];

  return (
    <div className="space-y-6">
      {/* Campaign Header */}
      <div className="bg-white border-2 border-black p-6 shadow-[6px_6px_0_#1a1a1a]">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-black text-black">{campaign.company_name}</h1>
            <p className="text-gray-600 mt-1">{campaign.role_title}</p>
            <div className="flex items-center gap-4 text-sm text-gray-500 mt-2">
              {campaign.package_lpa && <span>💰 {campaign.package_lpa} LPA</span>}
              {campaign.min_cgpa && <span>📊 Min CGPA: {campaign.min_cgpa}</span>}
              {campaign.drive_date && <span>📅 {new Date(campaign.drive_date).toLocaleDateString()}</span>}
            </div>
          </div>
          <span className={`px-3 py-1.5 text-sm font-medium ${campaign.status === "active" || campaign.status === "published" ? "bg-[#06d6a0] text-black border-2 border-black" : campaign.status === "completed" ? "bg-[#f72585] text-white border-2 border-black" : "bg-gray-200 text-black border-2 border-black"}`}>
            {campaign.status}
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-white p-1.5 border-2 border-black shadow-[2px_2px_0_#1a1a1a]">
        {tabs.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)} className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium transition-all ${tab === t.key ? "bg-white text-black shadow-md" : "text-gray-500 hover:text-gray-700"}`}>
            <span>{t.icon}</span> {t.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === "pipeline" && <PipelineTab campaignId={campaignId} token={token!} />}
      {tab === "applications" && <ApplicationsTab campaignId={campaignId} token={token!} />}
      {tab === "leaderboard" && <LeaderboardTab campaignId={campaignId} token={token!} />}
      {tab === "assessments" && <AssessmentsTab campaignId={campaignId} token={token!} />}
      {tab === "interviews" && <InterviewsTab campaignId={campaignId} token={token!} />}
    </div>
  );
}

/* ========== PIPELINE TAB ========== */
function PipelineTab({ campaignId, token }: { campaignId: number; token: string }) {
  const [blocks, setBlocks] = useState<any[]>([]);
  const [blockTypes, setBlockTypes] = useState<any[]>([]);
  const [presets, setPresets] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [newBlock, setNewBlock] = useState({ block_type_slug: "", weight_percentage: "10", threshold: "0", is_eliminatory: false, ai_enabled: false });

  const loadPipeline = useCallback(async () => {
    const [b, bt, p] = await Promise.all([
      blockApi.list(token, campaignId).catch(() => []),
      blockApi.types().catch(() => []),
      blockApi.presets().catch(() => []),
    ]);
    setBlocks(Array.isArray(b) ? b : []);
    setBlockTypes(Array.isArray(bt) ? bt : []);
    setPresets(p && typeof p === 'object' ? p : null);
    setLoading(false);
  }, [campaignId, token]);

  useEffect(() => { loadPipeline(); }, [loadPipeline]);

  const applyPreset = async (slug: string) => {
    try {
      await blockApi.applyPreset(token, campaignId, slug);
      await loadPipeline();
    } catch (err: any) { alert(err.message || "Failed"); }
  };

  const addBlock = async () => {
    if (!newBlock.block_type_slug) return;
    setAdding(true);
    try {
      const matchedType = blockTypes.find((bt: any) => bt.slug === newBlock.block_type_slug);
      const displayName = matchedType?.name || newBlock.block_type_slug.replace(/_/g, " ").replace(/\b\w/g, (c: string) => c.toUpperCase());
      await blockApi.add(token, campaignId, {
        block_type_slug: newBlock.block_type_slug,
        display_name: displayName,
        weight_percentage: parseFloat(newBlock.weight_percentage),
        threshold: parseFloat(newBlock.threshold),
        is_eliminatory: newBlock.is_eliminatory,
        ai_enabled: newBlock.ai_enabled,
        sort_order: blocks.length,
      });
      await loadPipeline();
      setNewBlock({ block_type_slug: "", weight_percentage: "10", threshold: "0", is_eliminatory: false, ai_enabled: false });
    } catch (err: any) { alert(err.message || "Failed"); } finally { setAdding(false); }
  };

  const removeBlock = async (id: number) => {
    try {
      await blockApi.delete(token, id);
      setBlocks(prev => prev.filter(b => b.id !== id));
    } catch (err: any) { alert(err.message || "Failed"); }
  };

  const moveBlock = async (idx: number, dir: -1 | 1) => {
    const newBlocks = [...blocks];
    const swapIdx = idx + dir;
    if (swapIdx < 0 || swapIdx >= newBlocks.length) return;
    [newBlocks[idx], newBlocks[swapIdx]] = [newBlocks[swapIdx], newBlocks[idx]];
    setBlocks(newBlocks);
    try {
      await blockApi.reorder(token, campaignId, newBlocks.map((b: any) => b.id));
    } catch {}
  };

  if (loading) return <div className="flex items-center justify-center h-32"><div className="animate-spin w-6 h-6 border-4 border-black border-t-[#4361ee]" /></div>;

  return (
    <div className="space-y-4">
      {/* Presets */}
      <div className="bg-white border-2 border-black p-5 shadow-[6px_6px_0_#1a1a1a]">
        <h3 className="font-bold text-black mb-3">Quick Presets</h3>
        <div className="flex flex-wrap gap-2">
          {presets && typeof presets === 'object' && Object.entries(presets).map(([slug, blocks]: [string, any]) => (
            <button key={slug} onClick={() => applyPreset(slug)} className="px-4 py-2 text-xs font-bold bg-white border-2 border-black shadow-[3px_3px_0_#1a1a1a] hover:bg-white hover:border-black transition-all">
              {slug.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}
            </button>
          ))}
        </div>
      </div>

      {/* Pipeline Blocks */}
      <div className="bg-white border-2 border-black p-5 shadow-[6px_6px_0_#1a1a1a]">
        <h3 className="font-bold text-black mb-3">Pipeline Blocks ({blocks.length})</h3>
        {blocks.length === 0 ? (
          <p className="text-gray-500 text-sm py-4 text-center">No blocks. Add blocks or apply a preset above.</p>
        ) : (
          <div className="space-y-2">
            {blocks.map((b: any, idx: number) => (
              <div key={b.id} className="flex items-center gap-3 p-3 bg-white border-2 border-black">
                <div className="flex flex-col gap-1">
                  <button onClick={() => moveBlock(idx, -1)} disabled={idx === 0} className="text-gray-400 hover:text-gray-600 disabled:opacity-30 text-xs">▲</button>
                  <button onClick={() => moveBlock(idx, 1)} disabled={idx === blocks.length - 1} className="text-gray-400 hover:text-gray-600 disabled:opacity-30 text-xs">▼</button>
                </div>
                <div className="w-8 h-8 bg-[#4361ee] flex items-center justify-center text-white text-xs font-bold">{idx + 1}</div>
                <div className="flex-1">
                  <span className="font-bold text-black text-sm">{b.display_name || b.block_type_slug}</span>
                  <div className="flex gap-3 text-xs text-gray-500 mt-0.5">
                    <span>Weight: {b.weight_percentage}%</span>
                    <span>Min Score: {b.threshold}%</span>
                    {b.is_eliminatory && <span className="text-[#f72585] font-bold">🚫 Eliminatory</span>}
                    {b.ai_enabled && <span className="text-[#4361ee] font-bold">🤖 AI Scored</span>}
                  </div>
                </div>
                <button onClick={() => removeBlock(b.id)} className="px-2 py-1 text-xs text-[#f72585] hover:bg-[#f72585]/20 transition-all">✕</button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Block */}
      <div className="bg-white border-2 border-black p-5 shadow-[6px_6px_0_#1a1a1a]">
        <h3 className="font-bold text-black mb-1">Add Block</h3>
        <p className="text-xs text-gray-500 mb-4">Add a stage to your hiring pipeline. Each block is a round students must pass.</p>
        <div className="space-y-4">
          {/* Row 1: Block Type */}
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Round Type <span className="text-[#f72585]">*</span></label>
            <select value={newBlock.block_type_slug} onChange={e => setNewBlock(p => ({ ...p, block_type_slug: e.target.value }))} aria-label="Block type" className="w-full px-3 py-2.5 border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-white text-sm">
              <option value="">-- Select Round Type --</option>
              {blockTypes.map((bt: any) => <option key={bt.slug} value={bt.slug}>{bt.display_name || bt.slug}</option>)}
            </select>
            <p className="text-[10px] text-gray-400 mt-1">e.g. Resume Screening, Technical Assessment, Aptitude Test, HR Interview</p>
          </div>

          {/* Row 2: Weight & Threshold */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Weight %</label>
              <input type="number" min="0" max="100" placeholder="10" value={newBlock.weight_percentage} onChange={e => setNewBlock(p => ({ ...p, weight_percentage: e.target.value }))} className="w-full px-3 py-2.5 border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-white text-sm" />
              <p className="text-[10px] text-gray-400 mt-1">How much this round counts in final score</p>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Min Score to Pass</label>
              <input type="number" min="0" max="100" placeholder="0" value={newBlock.threshold} onChange={e => setNewBlock(p => ({ ...p, threshold: e.target.value }))} className="w-full px-3 py-2.5 border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-white text-sm" />
              <p className="text-[10px] text-gray-400 mt-1">Minimum score (%) to clear this round</p>
            </div>
          </div>

          {/* Row 3: Toggles */}
          <div className="flex flex-wrap gap-4">
            <label className="flex items-center gap-2 px-3 py-2 border-2 border-black bg-white cursor-pointer hover:bg-gray-50 transition-all">
              <input type="checkbox" checked={newBlock.is_eliminatory} onChange={e => setNewBlock(p => ({ ...p, is_eliminatory: e.target.checked }))} className="accent-[#f72585] w-4 h-4" />
              <div>
                <span className="text-sm font-bold text-black">Eliminatory</span>
                <p className="text-[10px] text-gray-400">Failing = rejected from drive</p>
              </div>
            </label>
            <label className="flex items-center gap-2 px-3 py-2 border-2 border-black bg-white cursor-pointer hover:bg-gray-50 transition-all">
              <input type="checkbox" checked={newBlock.ai_enabled} onChange={e => setNewBlock(p => ({ ...p, ai_enabled: e.target.checked }))} className="accent-[#4361ee] w-4 h-4" />
              <div>
                <span className="text-sm font-bold text-black">AI Scoring</span>
                <p className="text-[10px] text-gray-400">Let AI auto-score this round</p>
              </div>
            </label>
          </div>

          {/* Button */}
          <button onClick={addBlock} disabled={adding || !newBlock.block_type_slug} className="w-full py-2.5 text-sm font-bold text-white bg-[#4361ee] border-2 border-black shadow-[4px_4px_0_#1a1a1a] hover:translate-x-px hover:translate-y-px hover:shadow-[2px_2px_0_#1a1a1a] transition-all disabled:opacity-50">
            {adding ? "Adding..." : "+ Add Round to Pipeline"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ========== APPLICATIONS TAB ========== */
function ApplicationsTab({ campaignId, token }: { campaignId: number; token: string }) {
  const [apps, setApps] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<number | null>(null);

  useEffect(() => {
    applicationApi.listForCampaign(token, campaignId).then((a: any) => {
      setApps(Array.isArray(a) ? a : []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [campaignId, token]);

  const updateStatus = async (appId: number, status: string) => {
    setUpdating(appId);
    try {
      await applicationApi.updateStatus(token, appId, status);
      setApps(prev => prev.map(a => a.id === appId ? { ...a, status } : a));
    } catch (err: any) { alert(err.message || "Failed"); } finally { setUpdating(null); }
  };

  const scoreApp = async (appId: number, blockInstanceId: number) => {
    const scoreStr = prompt("Enter score (0-100):");
    if (!scoreStr) return;
    try {
      await applicationApi.score(token, appId, { block_instance_id: blockInstanceId, manual_score: parseFloat(scoreStr) });
      alert("Score saved!");
    } catch (err: any) { alert(err.message || "Failed"); }
  };

  if (loading) return <div className="flex items-center justify-center h-32"><div className="animate-spin w-6 h-6 border-4 border-black border-t-[#4361ee]" /></div>;

  return (
    <div className="bg-white border-2 border-black p-5 shadow-[6px_6px_0_#1a1a1a]">
      <h3 className="font-bold text-black mb-4">Applications ({apps.length})</h3>
      {apps.length === 0 ? (
        <p className="text-gray-500 text-sm py-8 text-center">No applications yet</p>
      ) : (
        <div className="space-y-3">
          {apps.map((a: any) => (
            <div key={a.id} className="flex items-center justify-between p-4 bg-white border-2 border-black">
              <div>
                <div className="font-bold text-black text-sm">{a.student_name || `Student #${a.user_id}`}</div>
                <div className="text-xs text-gray-500">{a.student_email} • Applied: {new Date(a.submitted_at || a.created_at).toLocaleDateString()}</div>
                {a.final_score != null && <div className="text-xs text-[#4361ee] font-medium mt-0.5">Score: {a.final_score?.toFixed(1)}</div>}
              </div>
              <div className="flex items-center gap-2">
                <span className={`px-2.5 py-1 text-xs font-bold ${a.status === "selected" ? "bg-[#06d6a0] text-black border-2 border-black" : a.status === "rejected" ? "bg-[#f72585] text-white border-2 border-black" : a.status === "shortlisted" ? "bg-[#4361ee] text-white border-2 border-black" : "bg-[#ffbe0b] text-black border-2 border-black"}`}>{a.status}</span>
                <select value={a.status} onChange={e => updateStatus(a.id, e.target.value)} disabled={updating === a.id} aria-label="Application status" className="px-2 py-1 text-xs border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-white text-gray-700">
                  <option value="applied">Applied</option>
                  <option value="in_progress">In Progress</option>
                  <option value="shortlisted">Shortlisted</option>
                  <option value="selected">Selected</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ========== LEADERBOARD TAB ========== */
function LeaderboardTab({ campaignId, token }: { campaignId: number; token: string }) {
  const [entries, setEntries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    leaderboardApi.get(token, campaignId).then((e: any) => {
      setEntries(Array.isArray(e) ? e : []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [campaignId, token]);

  if (loading) return <div className="flex items-center justify-center h-32"><div className="animate-spin w-6 h-6 border-4 border-black border-t-[#4361ee]" /></div>;

  return (
    <div className="bg-white border-2 border-black p-5 shadow-[6px_6px_0_#1a1a1a]">
      <h3 className="font-bold text-black mb-4">🏆 Leaderboard</h3>
      {entries.length === 0 ? (
        <p className="text-gray-500 text-sm py-8 text-center">No scored candidates yet</p>
      ) : (
        <div className="space-y-2">
          {entries.map((e: any, i: number) => (
            <div key={i} className={`flex items-center gap-4 p-3 border ${i < 3 ? "bg-[#ffbe0b]/20 border-[#ffbe0b]" : "bg-white border-gray-100"}`}>
              <div className={`w-8 h-8 flex items-center justify-center text-sm font-bold ${i === 0 ? "bg-yellow-400 text-white" : i === 1 ? "bg-gray-400 text-white" : i === 2 ? "bg-amber-600 text-white" : "bg-gray-200 text-black border-2 border-black"}`}>
                {i + 1}
              </div>
              <div className="flex-1">
                <div className="font-bold text-black text-sm">{e.student_name || `Student #${e.student_id}`}</div>
                {e.student_email && <div className="text-xs text-gray-500">{e.student_email}</div>}
              </div>
              <div className="text-right">
                <div className="font-bold text-black">{e.final_score?.toFixed(1) || "0.0"}</div>
                <div className="text-xs text-gray-500">score</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ========== ASSESSMENTS TAB ========== */
function AssessmentsTab({ campaignId, token }: { campaignId: number; token: string }) {
  const [assessments, setAssessments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [aiForm, setAiForm] = useState({ title: "", num_questions: "10", difficulty: "medium", duration_minutes: "30" });
  const [genResult, setGenResult] = useState<any>(null);

  useEffect(() => {
    assessmentApi.listForCampaign(token, campaignId).then((a: any) => {
      setAssessments(Array.isArray(a) ? a : []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [campaignId, token]);

  const handleAiGenerate = async () => {
    if (!aiForm.title.trim()) return alert("Enter an assessment name");
    setGenerating(true);
    setGenResult(null);
    try {
      const created = await assessmentApi.aiGenerate(token, {
        title: aiForm.title,
        campaign_id: campaignId,
        num_questions: parseInt(aiForm.num_questions) || 10,
        difficulty: aiForm.difficulty,
        duration_minutes: parseInt(aiForm.duration_minutes) || 30,
      });
      setAssessments(prev => [...prev, created]);
      setGenResult(created);
      setAiForm({ title: "", num_questions: "10", difficulty: "medium", duration_minutes: "30" });
    } catch (err: any) { alert(err.message || "AI generation failed"); } finally { setGenerating(false); }
  };

  if (loading) return <div className="flex items-center justify-center h-32"><div className="animate-spin w-6 h-6 border-4 border-black border-t-[#4361ee]" /></div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-bold text-black">Assessments ({assessments.length})</h3>
        <button onClick={() => { setShowForm(!showForm); setGenResult(null); }} className="px-4 py-2 text-sm font-bold text-white bg-[#7209b7] shadow-[4px_4px_0_#1a1a1a] hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[2px_2px_0_#1a1a1a] transition-all">
          {showForm ? "✕ Cancel" : "🤖 AI Generate Assessment"}
        </button>
      </div>

      {showForm && (
        <div className="bg-[#f0e6d3] border-3 border-black p-6 shadow-[6px_6px_0_#1a1a1a] space-y-4">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-2xl">🧠</span>
            <h4 className="font-black text-black text-lg">One-Click AI Assessment Generator</h4>
          </div>
          <p className="text-sm text-gray-600">Enter just the name — AI creates unique random questions based on the campaign JD & skills!</p>

          <input type="text" placeholder="Assessment Name (e.g. 'Round 1 - Technical Aptitude')" value={aiForm.title} onChange={e => setAiForm(p => ({ ...p, title: e.target.value }))} className="w-full px-4 py-3 border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-white text-sm font-medium focus:outline-none focus:border-[#4361ee]" />

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Questions</label>
              <select title="Number of questions" value={aiForm.num_questions} onChange={e => setAiForm(p => ({ ...p, num_questions: e.target.value }))} className="w-full px-3 py-2.5 border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-white text-sm">
                <option value="5">5</option>
                <option value="10">10</option>
                <option value="15">15</option>
                <option value="20">20</option>
                <option value="25">25</option>
                <option value="30">30</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Difficulty</label>
              <select title="Difficulty level" value={aiForm.difficulty} onChange={e => setAiForm(p => ({ ...p, difficulty: e.target.value }))} className="w-full px-3 py-2.5 border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-white text-sm">
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
                <option value="mixed">Mixed</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Duration</label>
              <select title="Duration" value={aiForm.duration_minutes} onChange={e => setAiForm(p => ({ ...p, duration_minutes: e.target.value }))} className="w-full px-3 py-2.5 border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-white text-sm">
                <option value="15">15 min</option>
                <option value="30">30 min</option>
                <option value="45">45 min</option>
                <option value="60">60 min</option>
                <option value="90">90 min</option>
              </select>
            </div>
          </div>

          <button onClick={handleAiGenerate} disabled={generating} className="w-full py-3 text-sm font-black text-white bg-[#7209b7] border-2 border-black shadow-[4px_4px_0_#1a1a1a] hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[2px_2px_0_#1a1a1a] transition-all disabled:opacity-50">
            {generating ? (
              <span className="flex items-center justify-center gap-2">
                <span className="animate-spin inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
                AI is generating questions...
              </span>
            ) : "🤖 Generate Assessment with AI"}
          </button>

          {genResult && (
            <div className="bg-[#06d6a0]/10 border-2 border-[#06d6a0] p-4 mt-2">
              <div className="flex items-center gap-2 text-[#06d6a0] font-bold text-sm">
                <span>✅</span> Assessment Created Successfully!
              </div>
              <p className="text-xs text-gray-600 mt-1">
                &quot;{genResult.title}&quot; — {genResult.questions_json?.length || 0} questions • {genResult.total_points} pts • {genResult.duration_minutes} min • Auto-published to students
              </p>
            </div>
          )}
        </div>
      )}

      {assessments.length === 0 && !showForm ? (
        <div className="bg-white border-2 border-black p-8 shadow-[6px_6px_0_#1a1a1a] text-center text-gray-500">
          <div className="text-3xl mb-2">📝</div>
          <p className="text-sm">No assessments yet</p>
          <button onClick={() => setShowForm(true)} className="mt-3 px-4 py-2 text-xs font-bold text-white bg-[#7209b7]">
            🤖 Create your first AI assessment
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {assessments.map((a: any) => (
            <div key={a.id} className="bg-white border-2 border-black p-4 shadow-[6px_6px_0_#1a1a1a]">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-bold text-black">{a.title}</div>
                  <div className="text-xs text-gray-500 mt-1">{a.description}</div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold text-[#4361ee]">{a.total_points} pts</div>
                  <div className="text-xs text-gray-500">⏱ {a.duration_minutes} min</div>
                </div>
              </div>
              <div className="flex items-center gap-3 mt-2">
                <span className="px-2 py-0.5 text-[10px] font-bold bg-[#ffbe0b]/20 border border-[#ffbe0b] text-black">{a.assessment_type?.toUpperCase() || "MCQ"}</span>
                <span className="px-2 py-0.5 text-[10px] font-bold bg-[#4361ee]/10 border border-[#4361ee] text-[#4361ee]">{a.questions_json?.length || 0} Q</span>
                {a.submission_count > 0 && <span className="px-2 py-0.5 text-[10px] font-bold bg-[#06d6a0]/10 border border-[#06d6a0] text-[#06d6a0]">{a.submission_count} submissions</span>}
                {a.is_published && <span className="px-2 py-0.5 text-[10px] font-bold bg-green-100 border border-green-400 text-green-700">Published</span>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ========== INTERVIEWS TAB ========== */
function InterviewsTab({ campaignId, token }: { campaignId: number; token: string }) {
  const [slots, setSlots] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ slot_date: "", start_time: "", end_time: "", venue: "Online", max_candidates: "1" });

  const loadSlots = useCallback(async () => {
    const s = await interviewApi.listSlots(token, campaignId).catch(() => []);
    setSlots(Array.isArray(s) ? s : []);
    setLoading(false);
  }, [campaignId, token]);

  useEffect(() => { loadSlots(); }, [loadSlots]);

  const handleCreate = async () => {
    if (!form.slot_date || !form.start_time || !form.end_time) return;
    setCreating(true);
    try {
      await interviewApi.createSlot(token, { campaign_id: campaignId, slot_date: form.slot_date, start_time: form.start_time, end_time: form.end_time, venue: form.venue, max_candidates: parseInt(form.max_candidates) || 1 });
      await loadSlots();
      setShowForm(false);
      setForm({ slot_date: "", start_time: "", end_time: "", venue: "Online", max_candidates: "1" });
    } catch (err: any) { alert(err.message || "Failed"); } finally { setCreating(false); }
  };

  if (loading) return <div className="flex items-center justify-center h-32"><div className="animate-spin w-6 h-6 border-4 border-black border-t-[#4361ee]" /></div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-bold text-black">Interview Slots ({slots.length})</h3>
        <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 text-sm font-bold text-white bg-[#4361ee]">
          {showForm ? "Cancel" : "+ Add Slots"}
        </button>
      </div>

      {showForm && (
        <div className="bg-white border-2 border-black p-5 shadow-[6px_6px_0_#1a1a1a] space-y-3">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Date</label>
              <input type="date" value={form.slot_date} onChange={e => setForm(p => ({ ...p, slot_date: e.target.value }))} aria-label="Slot date" className="w-full px-3 py-2 border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-white text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Start Time</label>
              <input type="time" value={form.start_time} onChange={e => setForm(p => ({ ...p, start_time: e.target.value }))} aria-label="Start time" className="w-full px-3 py-2 border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-white text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">End Time</label>
              <input type="time" value={form.end_time} onChange={e => setForm(p => ({ ...p, end_time: e.target.value }))} aria-label="End time" className="w-full px-3 py-2 border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-white text-sm" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input type="text" placeholder="Venue" value={form.venue} onChange={e => setForm(p => ({ ...p, venue: e.target.value }))} className="px-3 py-2 border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-white text-sm" />
            <input type="number" placeholder="Max Candidates" value={form.max_candidates} onChange={e => setForm(p => ({ ...p, max_candidates: e.target.value }))} className="px-3 py-2 border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-white text-sm" />
          </div>
          <button onClick={handleCreate} disabled={creating} className="px-5 py-2 text-sm font-bold text-white bg-[#4361ee] disabled:opacity-50">
            {creating ? "Creating..." : "Create Slot"}
          </button>
        </div>
      )}

      {slots.length === 0 && !showForm ? (
        <div className="bg-white border-2 border-black p-8 shadow-[6px_6px_0_#1a1a1a] text-center text-gray-500">
          <div className="text-3xl mb-2">📅</div>
          <p className="text-sm">No interview slots</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {slots.map((s: any) => (
            <div key={s.id} className={`bg-white border p-4 shadow-[6px_6px_0_#1a1a1a] ${s.booked_count > 0 ? "border-[#4361ee]" : "border-black"}`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-bold text-black">Slot #{s.id}</span>
                <span className={`px-2 py-0.5 text-xs ${s.booked_count >= s.max_candidates ? "bg-[#4361ee] text-white border-2 border-black" : "bg-[#06d6a0] text-black border-2 border-black"}`}>{s.booked_count >= s.max_candidates ? "Full" : "Open"}</span>
              </div>
              <div className="text-xs text-gray-600 space-y-0.5">
                <div>📅 {s.slot_date}</div>
                <div>⏰ {s.start_time} — {s.end_time}</div>
                {s.venue && <div>📍 {s.venue}</div>}
                <div>👥 {s.booked_count}/{s.max_candidates} booked</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
