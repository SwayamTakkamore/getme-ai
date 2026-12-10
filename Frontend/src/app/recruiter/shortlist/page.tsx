"use client";
import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/lib/auth";
import { DashboardLayout } from "@/components/sidebar";
import { campaignApi, applicationApi, recruiterApi } from "@/lib/api";

const STATUS_COLORS: Record<string, string> = {
  applied: "bg-gray-200 text-black",
  under_review: "bg-[#ffbe0b] text-black",
  shortlisted: "bg-[#4361ee] text-white",
  selected: "bg-[#06d6a0] text-black",
  rejected: "bg-[#f72585] text-white",
  waitlisted: "bg-[#7209b7] text-white",
  withdrawn: "bg-gray-400 text-white",
};

export default function ShortlistPage() {
  const { token } = useAuth();
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [selectedCampaign, setSelectedCampaign] = useState<number | null>(null);
  const [applications, setApplications] = useState<any[]>([]);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(false);
  const [acting, setActing] = useState(false);
  const [filter, setFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"score" | "cgpa" | "name">("score");

  useEffect(() => {
    if (token) campaignApi.list(token).then(c => setCampaigns(Array.isArray(c) ? c : [])).catch(() => {});
  }, [token]);

  const loadApps = useCallback(async (id: number) => {
    if (!token) return;
    setLoading(true);
    try {
      const apps = await applicationApi.listForCampaign(token, id);
      setApplications(Array.isArray(apps) ? apps : []);
    } catch { /* ignore */ }
    setLoading(false);
  }, [token]);

  useEffect(() => {
    if (selectedCampaign) {
      loadApps(selectedCampaign);
      setSelected(new Set());
    }
  }, [selectedCampaign, loadApps]);

  const toggleSelect = (id: number) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const selectAll = () => {
    if (selected.size === filteredApps.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(filteredApps.map((a: any) => a.id)));
    }
  };

  const handleBulkAction = async (newStatus: string) => {
    if (!selectedCampaign || !token || selected.size === 0) return;
    const label = newStatus === "selected" ? "SELECT" : newStatus === "shortlisted" ? "SHORTLIST" : "REJECT";
    if (!confirm(`Are you sure you want to ${label} ${selected.size} candidate(s)?`)) return;
    setActing(true);
    try {
      await recruiterApi.bulkSelect(token, selectedCampaign, {
        application_ids: Array.from(selected),
        status: newStatus,
      });
      await loadApps(selectedCampaign);
      setSelected(new Set());
    } catch (err: any) {
      alert(err.message || "Action failed");
    } finally {
      setActing(false);
    }
  };

  const filteredApps = applications
    .filter((a: any) => filter === "all" || a.status === filter)
    .sort((a: any, b: any) => {
      if (sortBy === "score") return (b.final_score || 0) - (a.final_score || 0);
      if (sortBy === "cgpa") return (b.student_cgpa || 0) - (a.student_cgpa || 0);
      return (a.student_name || "").localeCompare(b.student_name || "");
    });

  const statusCounts = applications.reduce((acc: Record<string, number>, a: any) => {
    acc[a.status] = (acc[a.status] || 0) + 1;
    return acc;
  }, {});

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-[#ffbe0b] border-3 border-black p-6 shadow-[6px_6px_0_#1a1a1a]">
          <h1 className="text-2xl font-black text-black">✅ Final Candidate Selection</h1>
          <p className="text-sm text-black/70 mt-1">Shortlist, select, or reject candidates in bulk</p>
        </div>

        {/* Campaign selector */}
        <div className="bg-white border-3 border-black p-4 shadow-[6px_6px_0_#1a1a1a] flex flex-wrap items-center gap-4">
          <label className="text-sm font-black text-black">Campaign:</label>
          <select value={selectedCampaign || ""} onChange={e => setSelectedCampaign(Number(e.target.value) || null)} className="flex-1 min-w-[200px] px-4 py-2 border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-white text-sm font-bold text-black">
            <option value="">— Select campaign —</option>
            {campaigns.map((c: any) => <option key={c.id} value={c.id}>{c.company_name} — {c.role_title}</option>)}
          </select>
          <select value={sortBy} onChange={e => setSortBy(e.target.value as any)} className="px-3 py-2 border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-white text-sm font-bold text-black">
            <option value="score">Sort: Score ↓</option>
            <option value="cgpa">Sort: CGPA ↓</option>
            <option value="name">Sort: Name A-Z</option>
          </select>
        </div>

        {loading && <div className="flex items-center justify-center h-40"><div className="animate-spin w-8 h-8 border-4 border-black border-t-[#4361ee]" /></div>}

        {!selectedCampaign && !loading && (
          <div className="bg-white border-3 border-black p-12 shadow-[6px_6px_0_#1a1a1a] text-center">
            <div className="text-5xl mb-3">📋</div>
            <p className="text-sm font-bold text-gray-500">Select a campaign to manage candidates</p>
          </div>
        )}

        {selectedCampaign && !loading && (
          <>
            {/* Status filter pills + bulk actions */}
            <div className="bg-white border-3 border-black p-4 shadow-[6px_6px_0_#1a1a1a]">
              <div className="flex flex-wrap items-center gap-3 mb-3">
                <span className="text-xs font-black text-gray-500 uppercase">Filter:</span>
                {["all", "applied", "under_review", "shortlisted", "selected", "rejected", "waitlisted"].map(s => (
                  <button key={s} onClick={() => setFilter(s)} className={`px-3 py-1 text-xs font-black border-2 border-black transition-all ${filter === s ? "bg-[#4361ee] text-white shadow-[2px_2px_0_#1a1a1a]" : "bg-white text-black hover:bg-gray-100"}`}>
                    {s === "all" ? `All (${applications.length})` : `${s} (${statusCounts[s] || 0})`}
                  </button>
                ))}
              </div>

              {/* Bulk actions */}
              <div className="flex flex-wrap items-center gap-3 pt-3 border-t-2 border-black">
                <button onClick={selectAll} className="px-4 py-2 text-xs font-black border-2 border-black bg-white hover:bg-gray-100 shadow-[3px_3px_0_#1a1a1a] hover:shadow-[1px_1px_0_#1a1a1a] hover:translate-x-[2px] hover:translate-y-[2px] transition-all">
                  {selected.size === filteredApps.length && filteredApps.length > 0 ? "⬜ Deselect All" : `☑ Select All (${filteredApps.length})`}
                </button>
                <span className="text-xs font-bold text-gray-500">{selected.size} selected</span>
                <div className="flex-1" />
                <button onClick={() => handleBulkAction("shortlisted")} disabled={selected.size === 0 || acting} className="px-4 py-2 text-xs font-black text-white bg-[#4361ee] border-2 border-black shadow-[3px_3px_0_#1a1a1a] hover:shadow-[1px_1px_0_#1a1a1a] hover:translate-x-[2px] hover:translate-y-[2px] transition-all disabled:opacity-50">
                  📋 Shortlist
                </button>
                <button onClick={() => handleBulkAction("selected")} disabled={selected.size === 0 || acting} className="px-4 py-2 text-xs font-black text-black bg-[#06d6a0] border-2 border-black shadow-[3px_3px_0_#1a1a1a] hover:shadow-[1px_1px_0_#1a1a1a] hover:translate-x-[2px] hover:translate-y-[2px] transition-all disabled:opacity-50">
                  ✅ Select Final
                </button>
                <button onClick={() => handleBulkAction("rejected")} disabled={selected.size === 0 || acting} className="px-4 py-2 text-xs font-black text-white bg-[#f72585] border-2 border-black shadow-[3px_3px_0_#1a1a1a] hover:shadow-[1px_1px_0_#1a1a1a] hover:translate-x-[2px] hover:translate-y-[2px] transition-all disabled:opacity-50">
                  ❌ Reject
                </button>
              </div>
            </div>

            {/* Candidate list */}
            <div className="space-y-2">
              {filteredApps.length === 0 ? (
                <div className="bg-white border-3 border-black p-8 shadow-[6px_6px_0_#1a1a1a] text-center text-sm font-bold text-gray-400">No candidates match the filter</div>
              ) : filteredApps.map((a: any, idx: number) => (
                <div key={a.id} className={`bg-white border-2 border-black shadow-[4px_4px_0_#1a1a1a] flex items-center gap-4 p-4 transition-all ${selected.has(a.id) ? "ring-2 ring-[#4361ee] bg-blue-50" : "hover:bg-gray-50"}`}>
                  {/* Checkbox */}
                  <button onClick={() => toggleSelect(a.id)} className={`w-6 h-6 border-2 border-black flex items-center justify-center text-xs font-black flex-shrink-0 ${selected.has(a.id) ? "bg-[#4361ee] text-white" : "bg-white"}`}>
                    {selected.has(a.id) ? "✓" : ""}
                  </button>
                  {/* Rank */}
                  <div className="w-8 h-8 bg-black border-2 border-black flex items-center justify-center text-white font-black text-xs flex-shrink-0">
                    {idx + 1}
                  </div>
                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="font-black text-black text-sm">{a.student_name || `Student #${a.user_id}`}</div>
                    <div className="text-xs text-gray-500">{a.student_email} • {a.student_branch} • CGPA: {a.student_cgpa || "N/A"}</div>
                  </div>
                  {/* Score */}
                  <div className="text-right flex-shrink-0">
                    <div className={`text-lg font-black ${(a.final_score || 0) >= 70 ? "text-[#06d6a0]" : (a.final_score || 0) >= 40 ? "text-[#ffbe0b]" : "text-[#f72585]"}`}>
                      {a.final_score?.toFixed(1) || "0.0"}
                    </div>
                    <div className="text-[10px] text-gray-400 font-bold uppercase">Final Score</div>
                  </div>
                  {/* Status */}
                  <span className={`px-3 py-1 text-xs font-black border-2 border-black flex-shrink-0 ${STATUS_COLORS[a.status] || STATUS_COLORS.applied}`}>
                    {a.status}
                  </span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
