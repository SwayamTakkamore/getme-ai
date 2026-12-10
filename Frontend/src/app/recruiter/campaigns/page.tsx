"use client";
import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { campaignApi } from "@/lib/api";
import Link from "next/link";

export default function RecruiterCampaignsPage() {
  const { token } = useAuth();
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [deleting, setDeleting] = useState<number | null>(null);

  useEffect(() => {
    if (!token) return;
    campaignApi.list(token).then(c => {
      setCampaigns(Array.isArray(c) ? c : []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [token]);

  const handleDelete = async (id: number) => {
    if (!token || !confirm("Delete this campaign permanently?")) return;
    setDeleting(id);
    try {
      await campaignApi.delete(token, id);
      setCampaigns(prev => prev.filter(c => c.id !== id));
    } catch (err: any) {
      alert(err.message || "Failed to delete");
    } finally {
      setDeleting(null);
    }
  };

  const toggleStatus = async (c: any) => {
    if (!token) return;
    const statusCycle: Record<string, string> = { draft: "published", published: "active", active: "completed", completed: "archived" };
    const newStatus = statusCycle[c.status] || "published";
    try {
      await campaignApi.update(token, c.id, { status: newStatus });
      setCampaigns(prev => prev.map(x => x.id === c.id ? { ...x, status: newStatus } : x));
    } catch (err: any) {
      alert(err.message || "Failed to update");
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-black">Campaigns</h1>
          <p className="text-gray-600 mt-1">Manage hiring campaigns</p>
        </div>
        <Link href="/recruiter/campaigns/new" className="px-5 py-2.5 text-sm font-bold text-white bg-[#4361ee] shadow-[4px_4px_0_#1a1a1a] transition-all">
          + New Campaign
        </Link>
      </div>

      <div className="flex flex-col md:flex-row gap-3">
        <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search campaigns..." className="flex-1 px-4 py-2.5 border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-white focus:shadow-[5px_5px_0_#4361ee] focus:border-[#4361ee] outline-none text-sm" />
        <div className="flex gap-2">
          {["all", "draft", "published", "active", "completed"].map(f => (
            <button key={f} onClick={() => setFilter(f)} className={`px-4 py-2 text-xs font-bold border transition-all capitalize ${filter === f ? "bg-[#4361ee] text-white border-black" : "bg-white text-gray-700 border-gray-200 hover:border-black"}`}>
              {f}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-500"><div className="text-4xl mb-3">📋</div><p>No campaigns found</p></div>
      ) : (
        <div className="space-y-3">
          {filtered.map((c: any) => (
            <div key={c.id} className="bg-white border-2 border-black p-5 shadow-[6px_6px_0_#1a1a1a] hover:shadow-[8px_8px_0_#1a1a1a] hover:-translate-x-0.5 hover:-translate-y-0.5 transition-all">
              <div className="flex items-center justify-between">
                <Link href={`/recruiter/campaigns/${c.id}`} className="flex-1">
                  <h3 className="font-bold text-black">{c.company_name} — {c.role_title}</h3>
                  <div className="flex items-center gap-4 text-sm text-gray-500 mt-1">
                    {c.package_lpa && <span>💰 {c.package_lpa} LPA</span>}
                    {c.min_cgpa && <span>📊 Min CGPA: {c.min_cgpa}</span>}
                    {c.drive_date && <span>📅 {new Date(c.drive_date).toLocaleDateString()}</span>}
                    <span>👥 {c.application_count || 0} applicants</span>
                  </div>
                </Link>
                <div className="flex items-center gap-2">
                  <span className={`px-2.5 py-1 text-xs font-bold ${c.status === "active" || c.status === "published" ? "bg-[#06d6a0] text-black border-2 border-black" : c.status === "completed" ? "bg-[#f72585] text-white border-2 border-black" : "bg-gray-200 text-black border-2 border-black"}`}>
                    {c.status}
                  </span>
                  <button onClick={() => toggleStatus(c)} className="px-3 py-1.5 text-xs font-bold text-gray-600 bg-white border-2 border-black shadow-[3px_3px_0_#1a1a1a] hover:bg-[#ffbe0b] transition-all">
                    {c.status === "draft" ? "Publish" : c.status === "published" ? "Activate" : c.status === "active" ? "Complete" : "Archive"}
                  </button>
                  <button onClick={() => handleDelete(c.id)} disabled={deleting === c.id} className="px-3 py-1.5 text-xs font-bold text-[#f72585] bg-[#f72585]/20 border border-[#f72585] hover:bg-[#f72585]/20 transition-all disabled:opacity-50">
                    {deleting === c.id ? "..." : "Delete"}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
