"use client";
import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { campaignApi, analyticsApi } from "@/lib/api";

export default function TpoCampaignsPage() {
  const { token } = useAuth();
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [selectedCampaign, setSelectedCampaign] = useState<any>(null);
  const [campaignAnalytics, setCampaignAnalytics] = useState<any>(null);

  useEffect(() => {
    if (!token) return;
    campaignApi.list(token).then(c => {
      setCampaigns(Array.isArray(c) ? c : []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [token]);

  const viewAnalytics = async (c: any) => {
    if (!token) return;
    setSelectedCampaign(c);
    try {
      const analytics = await analyticsApi.campaign(token, c.id);
      setCampaignAnalytics(analytics);
    } catch { setCampaignAnalytics(null); }
  };

  const filtered = campaigns.filter(c => {
    const matchSearch = !search || c.company_name?.toLowerCase().includes(search.toLowerCase()) || c.role_title?.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === "all" || c.status === filter;
    return matchSearch && matchFilter;
  });

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin w-8 h-8 border-4 border-black border-t-[#4361ee]" /></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-black">All Campaigns</h1>
        <p className="text-gray-600 mt-1">Monitor all placement drives</p>
      </div>

      <div className="flex flex-col md:flex-row gap-3">
        <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search campaigns..." className="flex-1 px-4 py-2.5 border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-white focus:shadow-[5px_5px_0_#4361ee] focus:border-[#4361ee] outline-none text-sm" />
        <div className="flex gap-2">
          {["all", "draft", "published", "active", "completed"].map(f => (
            <button key={f} onClick={() => setFilter(f)} className={`px-4 py-2 text-xs font-bold border transition-all capitalize ${filter === f ? "bg-[#4361ee] text-white border-black" : "bg-white text-gray-700 border-gray-200 hover:border-black"}`}>{f}</button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Campaign List */}
        <div className="space-y-3">
          {filtered.length === 0 ? (
            <div className="text-center py-16 text-gray-500"><div className="text-4xl mb-3">📋</div><p>No campaigns found</p></div>
          ) : filtered.map((c: any) => (
            <button key={c.id} onClick={() => viewAnalytics(c)} className={`w-full text-left p-4 border transition-all ${selectedCampaign?.id === c.id ? "bg-[#ffbe0b] border-[#4361ee] shadow-md" : "bg-white border-black shadow-[6px_6px_0_#1a1a1a] hover:shadow-[8px_8px_0_#1a1a1a] hover:-translate-x-0.5 hover:-translate-y-0.5"}`}>
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-bold text-black">{c.company_name}</div>
                  <div className="text-sm text-gray-600">{c.role_title}</div>
                  <div className="flex gap-3 text-xs text-gray-500 mt-1">
                    {c.package_lpa && <span>💰 {c.package_lpa} LPA</span>}
                    {c.drive_date && <span>📅 {new Date(c.drive_date).toLocaleDateString()}</span>}
                    <span>👥 {c.application_count || 0} apps</span>
                  </div>
                </div>
                <span className={`px-2.5 py-1 text-xs font-bold ${c.status === "active" || c.status === "published" ? "bg-[#06d6a0] text-black border-2 border-black" : c.status === "completed" || c.status === "archived" ? "bg-[#f72585] text-white border-2 border-black" : "bg-gray-200 text-black border-2 border-black"}`}>{c.status}</span>
              </div>
            </button>
          ))}
        </div>

        {/* Campaign Analytics Detail */}
        <div>
          {selectedCampaign ? (
            <div className="bg-white border-2 border-black p-6 shadow-[6px_6px_0_#1a1a1a] sticky top-6">
              <h3 className="font-bold text-black mb-4">{selectedCampaign.company_name} — Analytics</h3>
              {campaignAnalytics ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 bg-white text-center">
                      <div className="text-2xl font-bold text-[#4361ee]">{campaignAnalytics.total_applications || 0}</div>
                      <div className="text-xs text-gray-500">Applications</div>
                    </div>
                    <div className="p-3 bg-white text-center">
                      <div className="text-2xl font-bold text-[#06d6a0]">{campaignAnalytics.selected_count || 0}</div>
                      <div className="text-xs text-gray-500">Selected</div>
                    </div>
                    <div className="p-3 bg-white text-center">
                      <div className="text-2xl font-bold text-purple-600">{campaignAnalytics.avg_score?.toFixed(1) || "N/A"}</div>
                      <div className="text-xs text-gray-500">Avg Score</div>
                    </div>
                    <div className="p-3 bg-white text-center">
                      <div className="text-2xl font-bold text-[#fb5607]">{campaignAnalytics.pipeline_blocks || 0}</div>
                      <div className="text-xs text-gray-500">Pipeline Blocks</div>
                    </div>
                  </div>
                  {selectedCampaign.jd_text && (
                    <div>
                      <h4 className="text-sm font-bold text-gray-700 mb-1">Job Description</h4>
                      <p className="text-xs text-gray-600 bg-white p-3">{selectedCampaign.jd_text}</p>
                    </div>
                  )}
                  {selectedCampaign.required_skills && (
                    <div>
                      <h4 className="text-sm font-bold text-gray-700 mb-1">Required Skills</h4>
                      <div className="flex flex-wrap gap-1">
                        {selectedCampaign.required_skills.split(",").map((s: string, i: number) => (
                          <span key={i} className="px-2 py-0.5 text-xs bg-[#ffbe0b] text-[#4361ee]">{s.trim()}</span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-gray-500 text-sm">Loading analytics...</p>
              )}
            </div>
          ) : (
            <div className="bg-white border-2 border-black p-12 shadow-[6px_6px_0_#1a1a1a] text-center text-gray-500">
              <div className="text-4xl mb-3">👈</div>
              <p className="text-sm">Select a campaign to view analytics</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
