"use client";
import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { campaignApi, applicationApi, studentApi } from "@/lib/api";

export default function StudentDrivesPage() {
  const { token } = useAuth();
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [myApps, setMyApps] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [skillGap, setSkillGap] = useState<any>(null);
  const [skillGapLoading, setSkillGapLoading] = useState<number | null>(null);
  const [skillGapCampaign, setSkillGapCampaign] = useState<string>("");

  useEffect(() => {
    if (!token) return;
    Promise.all([
      campaignApi.list(token).catch(() => []),
      applicationApi.myApplications(token).catch(() => []),
    ]).then(([c, a]) => {
      setCampaigns(Array.isArray(c) ? c : []);
      setMyApps(Array.isArray(a) ? a : []);
      setLoading(false);
    });
  }, [token]);

  const appliedCampaignIds = new Set(myApps.map((a: any) => a.campaign_id));

  const handleApply = async (campaignId: number) => {
    if (!token) return;
    setApplying(campaignId);
    try {
      const app = await applicationApi.apply(token, campaignId);
      setMyApps(prev => [...prev, app]);
    } catch (err: any) {
      alert(err.message || "Failed to apply");
    } finally {
      setApplying(null);
    }
  };

  const handleSkillGap = async (campaignId: number, campaignName: string) => {
    if (!token) return;
    setSkillGapLoading(campaignId);
    setSkillGapCampaign(campaignName);
    try {
      const data = await studentApi.skillGap(token, campaignId);
      setSkillGap(data);
    } catch {
      setSkillGap({ error: true });
    } finally {
      setSkillGapLoading(null);
    }
  };

  const filtered = campaigns.filter(c => {
    const matchesSearch = !search || c.company_name?.toLowerCase().includes(search.toLowerCase()) || c.role_title?.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filter === "all" || c.status === filter;
    return matchesSearch && matchesFilter;
  });

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin w-8 h-8 border-4 border-black border-t-[#4361ee]" /></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-black uppercase">Placement Drives</h1>
        <p className="text-gray-600 mt-1 font-medium">Browse and apply to active campus drives</p>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3">
        <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search companies or roles..." className="flex-1 px-4 py-2.5 border-3 border-black shadow-[3px_3px_0_#1a1a1a] bg-white focus:shadow-[5px_5px_0_#4361ee] focus:border-[#4361ee] outline-none text-sm font-medium" />
        <div className="flex gap-2">
          {["all", "published", "active", "completed"].map(f => (
            <button key={f} onClick={() => setFilter(f)} className={`px-4 py-2 text-xs font-bold border-2 transition-all capitalize ${filter === f ? "bg-[#4361ee] text-white border-black shadow-[3px_3px_0_#1a1a1a]" : "bg-white text-gray-700 border-gray-300 hover:border-black"}`}>
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Skill Gap Modal */}
      {skillGap && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setSkillGap(null)}>
          <div className="bg-[#f0e6d3] border-3 border-black shadow-[8px_8px_0_#1a1a1a] max-w-lg w-full max-h-[80vh] overflow-y-auto p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-black text-black uppercase">🧠 Skill Gap Analysis</h2>
              <button onClick={() => setSkillGap(null)} className="w-8 h-8 bg-[#f72585] text-white border-2 border-black font-black text-sm hover:shadow-[3px_3px_0_#1a1a1a] transition-all">✕</button>
            </div>
            <p className="text-sm text-gray-600 font-medium mb-4">For: <span className="font-bold text-black">{skillGapCampaign}</span></p>

            {skillGap.error ? (
              <p className="text-[#f72585] font-bold text-sm">Could not analyze skill gap. Complete your profile with skills first.</p>
            ) : (
              <div className="space-y-4">
                {/* Match Percentage */}
                <div className="bg-white border-2 border-black p-4 shadow-[3px_3px_0_#1a1a1a]">
                  <div className="text-sm text-gray-500 font-bold uppercase">Match Score</div>
                  <div className="text-4xl font-black mt-1" style={{ color: (skillGap.match_percentage || 0) >= 70 ? "#06d6a0" : (skillGap.match_percentage || 0) >= 40 ? "#ffbe0b" : "#f72585" }}>
                    {skillGap.match_percentage ?? 0}%
                  </div>
                  <div className="w-full bg-gray-200 border-2 border-black h-3 mt-2">
                    <div className="h-full transition-all" style={{
                      width: `${Math.min(100, skillGap.match_percentage || 0)}%`,
                      backgroundColor: (skillGap.match_percentage || 0) >= 70 ? "#06d6a0" : (skillGap.match_percentage || 0) >= 40 ? "#ffbe0b" : "#f72585",
                    }} />
                  </div>
                </div>

                {/* Matched Skills */}
                {skillGap.matched_skills?.length > 0 && (
                  <div>
                    <h3 className="font-black text-sm uppercase text-[#06d6a0] mb-2">✅ Matched Skills ({skillGap.matched_skills.length})</h3>
                    <div className="flex flex-wrap gap-1.5">
                      {skillGap.matched_skills.map((s: string, i: number) => (
                        <span key={i} className="px-2.5 py-1 text-xs font-bold bg-[#06d6a0]/20 text-[#06d6a0] border-2 border-[#06d6a0]">{s}</span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Missing Skills */}
                {skillGap.missing_skills?.length > 0 && (
                  <div>
                    <h3 className="font-black text-sm uppercase text-[#f72585] mb-2">❌ Missing Skills ({skillGap.missing_skills.length})</h3>
                    <div className="flex flex-wrap gap-1.5">
                      {skillGap.missing_skills.map((s: string, i: number) => (
                        <span key={i} className="px-2.5 py-1 text-xs font-bold bg-[#f72585]/15 text-[#f72585] border-2 border-[#f72585]">{s}</span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Learning Plan */}
                {skillGap.learning_plan?.length > 0 && (
                  <div>
                    <h3 className="font-black text-sm uppercase text-[#4361ee] mb-2">📚 Learning Plan</h3>
                    <div className="space-y-2">
                      {skillGap.learning_plan.map((item: any, i: number) => (
                        <div key={i} className="bg-white border-2 border-black p-3 shadow-[2px_2px_0_#1a1a1a]">
                          <div className="font-bold text-sm text-black">{item.skill || item}</div>
                          {item.resource && <div className="text-xs text-[#4361ee] font-medium mt-1">📖 {item.resource}</div>}
                          {item.timeframe && <div className="text-xs text-gray-500 font-medium mt-0.5">⏱ {item.timeframe}</div>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Campaign Cards */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-500">
          <div className="text-4xl mb-3">🔍</div>
          <p className="font-medium">No drives found matching your criteria</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((c: any) => {
            const applied = appliedCampaignIds.has(c.id);
            const app = myApps.find(a => a.campaign_id === c.id);
            return (
              <div key={c.id} className="bg-white border-3 border-black p-6 shadow-[6px_6px_0_#1a1a1a] hover:shadow-[8px_8px_0_#1a1a1a] hover:-translate-x-0.5 hover:-translate-y-0.5 transition-all">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-black text-black">{c.company_name}</h3>
                    <p className="text-sm text-gray-600 font-medium">{c.role_title}</p>
                  </div>
                  <span className={`px-2.5 py-1 text-xs font-bold ${c.status === "active" || c.status === "published" ? "bg-[#06d6a0] text-black border-2 border-black" : c.status === "completed" ? "bg-[#f72585] text-white border-2 border-black" : "bg-gray-200 text-black border-2 border-black"}`}>
                    {c.status}
                  </span>
                </div>

                <div className="space-y-2 text-sm text-gray-600 mb-4">
                  {c.package_lpa && <div>💰 Package: <span className="font-bold text-black">{c.package_lpa} LPA</span></div>}
                  {c.min_cgpa && <div>📊 Min CGPA: <span className="font-bold text-black">{c.min_cgpa}</span></div>}
                  {c.preferred_branches && <div>🎓 Branches: <span className="font-bold text-black">{c.preferred_branches}</span></div>}
                  {c.drive_date && <div>📅 Drive: <span className="font-bold text-black">{new Date(c.drive_date).toLocaleDateString()}</span></div>}
                  {c.required_skills && <div className="flex flex-wrap gap-1 mt-1">{c.required_skills.split(",").map((s: string, i: number) => <span key={i} className="px-2 py-0.5 text-xs font-bold bg-[#ffbe0b]/30 text-[#4361ee] border border-[#ffbe0b]">{s.trim()}</span>)}</div>}
                </div>

                {c.jd_text && <p className="text-xs text-gray-500 line-clamp-2 mb-4 font-medium">{c.jd_text}</p>}

                <div className="flex items-center gap-2">
                  {applied ? (
                    <div className="flex items-center justify-between flex-1">
                      <span className="text-sm text-[#06d6a0] font-bold">✅ Applied</span>
                      {app && <span className={`px-2.5 py-1 text-xs font-bold ${app.status === "selected" ? "bg-[#06d6a0] text-black border-2 border-black" : app.status === "rejected" ? "bg-[#f72585] text-white border-2 border-black" : "bg-[#ffbe0b] text-black border-2 border-black"}`}>{app.status}</span>}
                    </div>
                  ) : (c.status === "active" || c.status === "published") ? (
                    <button onClick={() => handleApply(c.id)} disabled={applying === c.id} className="flex-1 py-2 text-sm font-bold text-white bg-[#4361ee] border-2 border-black shadow-[4px_4px_0_#1a1a1a] hover:shadow-[5px_5px_0_#1a1a1a] transition-all disabled:opacity-50">
                      {applying === c.id ? "Applying..." : "Apply Now"}
                    </button>
                  ) : (
                    <div className="flex-1 text-center text-sm text-gray-400 py-2 font-medium">Applications Closed</div>
                  )}

                  {/* Skill Gap Button */}
                  <button
                    onClick={() => handleSkillGap(c.id, `${c.company_name} — ${c.role_title}`)}
                    disabled={skillGapLoading === c.id}
                    className="px-3 py-2 text-xs font-bold bg-[#7209b7] text-white border-2 border-black shadow-[3px_3px_0_#1a1a1a] hover:shadow-[4px_4px_0_#1a1a1a] transition-all disabled:opacity-50"
                    title="AI Skill Gap Analysis"
                  >
                    {skillGapLoading === c.id ? "..." : "🧠 Gap"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
