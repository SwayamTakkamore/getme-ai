"use client";
import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { campaignApi } from "@/lib/api";
import Link from "next/link";

export default function RecruiterDashboard() {
  const { user, token } = useAuth();
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    campaignApi.list(token).then(c => {
      setCampaigns(Array.isArray(c) ? c : []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [token]);

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin w-8 h-8 border-4 border-black border-t-[#4361ee]" /></div>;

  const myCampaigns = campaigns.filter(c => c.created_by === user?.id);
  const openCount = myCampaigns.filter(c => c.status === "open").length;
  const totalApps = myCampaigns.reduce((sum, c) => sum + (c.application_count || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-black">Recruiter Dashboard</h1>
          <p className="text-gray-600 mt-1">Manage your hiring campaigns</p>
        </div>
        <Link href="/recruiter/campaigns/new" className="px-5 py-2.5 text-sm font-bold text-white bg-[#4361ee] shadow-[4px_4px_0_#1a1a1a] transition-all">
          + New Campaign
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white border-2 border-black p-5 shadow-[6px_6px_0_#1a1a1a]">
          <div className="text-sm text-gray-500">My Campaigns</div>
          <div className="text-2xl font-black text-black mt-1">{myCampaigns.length}</div>
        </div>
        <div className="bg-white border-2 border-black p-5 shadow-[6px_6px_0_#1a1a1a]">
          <div className="text-sm text-gray-500">Active</div>
          <div className="text-2xl font-bold text-[#06d6a0] mt-1">{openCount}</div>
        </div>
        <div className="bg-white border-2 border-black p-5 shadow-[6px_6px_0_#1a1a1a]">
          <div className="text-sm text-gray-500">Total Applications</div>
          <div className="text-2xl font-bold text-[#4361ee] mt-1">{totalApps}</div>
        </div>
        <div className="bg-white border-2 border-black p-5 shadow-[6px_6px_0_#1a1a1a]">
          <div className="text-sm text-gray-500">All Campaigns</div>
          <div className="text-2xl font-black text-black mt-1">{campaigns.length}</div>
        </div>
      </div>

      {/* Recent Campaigns */}
      <div className="bg-white border-2 border-black p-6 shadow-[6px_6px_0_#1a1a1a]">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-black text-black uppercase">Recent Campaigns</h2>
          <Link href="/recruiter/campaigns" className="text-sm text-[#4361ee] hover:text-[#4361ee] font-medium">View All →</Link>
        </div>
        {myCampaigns.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <div className="text-4xl mb-3">📋</div>
            <p>No campaigns yet</p>
            <Link href="/recruiter/campaigns/new" className="inline-block mt-3 text-[#4361ee] font-medium hover:text-[#4361ee]">Create your first campaign →</Link>
          </div>
        ) : (
          <div className="space-y-3">
            {myCampaigns.slice(0, 5).map((c: any) => (
              <Link key={c.id} href={`/recruiter/campaigns/${c.id}`} className="flex items-center justify-between p-4 bg-white border-2 border-black hover:bg-white hover:shadow-md transition-all">
                <div>
                  <div className="font-bold text-black">{c.company_name} — {c.role_title}</div>
                  <div className="text-xs text-gray-500 mt-0.5">{c.package_lpa ? `${c.package_lpa} LPA` : ""} {c.drive_date ? `• Drive: ${new Date(c.drive_date).toLocaleDateString()}` : ""}</div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm text-gray-500">{c.application_count || 0} apps</span>
                  <span className={`px-2.5 py-1 text-xs font-bold ${c.status === "open" ? "bg-[#06d6a0] text-black border-2 border-black" : c.status === "closed" ? "bg-[#f72585] text-white border-2 border-black" : "bg-gray-200 text-black border-2 border-black"}`}>
                    {c.status}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
