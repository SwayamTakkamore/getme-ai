"use client";
import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { analyticsApi, campaignApi } from "@/lib/api";
import Link from "next/link";

export default function TpoDashboard() {
  const { user, token } = useAuth();
  const [overview, setOverview] = useState<any>(null);
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    Promise.all([
      analyticsApi.overview(token).catch(() => null),
      campaignApi.list(token).catch(() => []),
    ]).then(([o, c]) => {
      setOverview(o);
      setCampaigns(Array.isArray(c) ? c : []);
      setLoading(false);
    });
  }, [token]);

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin w-8 h-8 border-4 border-black border-t-[#4361ee]" /></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-black">TPO Dashboard</h1>
        <p className="text-gray-600 mt-1">Institutional placement overview</p>
      </div>

      {/* Overview Stats */}
      {overview && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white border-2 border-black p-5 shadow-[6px_6px_0_#1a1a1a]">
            <div className="text-sm text-gray-500">Total Students</div>
            <div className="text-2xl font-black text-black mt-1">{overview.total_students || 0}</div>
          </div>
          <div className="bg-white border-2 border-black p-5 shadow-[6px_6px_0_#1a1a1a]">
            <div className="text-sm text-gray-500">Active Campaigns</div>
            <div className="text-2xl font-bold text-[#4361ee] mt-1">{overview.active_campaigns || 0}</div>
          </div>
          <div className="bg-white border-2 border-black p-5 shadow-[6px_6px_0_#1a1a1a]">
            <div className="text-sm text-gray-500">Total Applications</div>
            <div className="text-2xl font-bold text-purple-600 mt-1">{overview.total_applications || 0}</div>
          </div>
          <div className="bg-white border-2 border-black p-5 shadow-[6px_6px_0_#1a1a1a]">
            <div className="text-sm text-gray-500">Placement Rate</div>
            <div className="text-2xl font-bold text-[#06d6a0] mt-1">{overview.placement_rate ? `${overview.placement_rate.toFixed(1)}%` : "N/A"}</div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Campaigns */}
        <div className="bg-white border-2 border-black p-6 shadow-[6px_6px_0_#1a1a1a]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-black text-black uppercase">Recent Campaigns</h2>
            <Link href="/tpo/campaigns" className="text-sm text-[#4361ee] hover:text-[#4361ee] font-medium">View All →</Link>
          </div>
          {campaigns.length === 0 ? (
            <p className="text-gray-500 text-sm py-8 text-center">No campaigns</p>
          ) : (
            <div className="space-y-3">
              {campaigns.slice(0, 6).map((c: any) => (
                <div key={c.id} className="flex items-center justify-between p-3 bg-white border-2 border-black">
                  <div>
                    <div className="font-bold text-black text-sm">{c.company_name}</div>
                    <div className="text-xs text-gray-500">{c.role_title} {c.package_lpa ? `• ${c.package_lpa} LPA` : ""}</div>
                  </div>
                  <span className={`px-2.5 py-1 text-xs font-bold ${c.status === "open" ? "bg-[#06d6a0] text-black border-2 border-black" : "bg-gray-200 text-black border-2 border-black"}`}>{c.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Stats */}
        <div className="bg-white border-2 border-black p-6 shadow-[6px_6px_0_#1a1a1a]">
          <h2 className="text-lg font-black text-black uppercase mb-4">Quick Actions</h2>
          <div className="space-y-3">
            <Link href="/tpo/analytics" className="flex items-center gap-3 p-4 bg-[#ffbe0b] border border-blue-100 hover:from-blue-100 hover:to-purple-100 transition-all">
              <span className="text-2xl">📊</span>
              <div>
                <div className="font-bold text-black text-sm">Analytics Dashboard</div>
                <div className="text-xs text-gray-500">Department-wise stats and trends</div>
              </div>
            </Link>
            <Link href="/tpo/campaigns" className="flex items-center gap-3 p-4 bg-[#06d6a0]/20 border-2 border-black shadow-[3px_3px_0_#1a1a1a] hover:bg-[#06d6a0]/40 transition-all">
              <span className="text-2xl">📋</span>
              <div>
                <div className="font-bold text-black text-sm">Manage Campaigns</div>
                <div className="text-xs text-gray-500">View all placement drives</div>
              </div>
            </Link>
          </div>
        </div>
      </div>

      {/* Placement Stats Card */}
      {overview && (
        <div className="bg-[#4361ee] p-6 shadow-[6px_6px_0_#1a1a1a] text-white">
          <h2 className="text-lg font-semibold mb-4">📈 Placement Summary</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <div className="text-blue-200 text-xs">Avg Package</div>
              <div className="text-2xl font-bold">{overview.avg_package ? `${overview.avg_package.toFixed(1)} LPA` : "N/A"}</div>
            </div>
            <div>
              <div className="text-blue-200 text-xs">Highest Package</div>
              <div className="text-2xl font-bold">{overview.highest_package ? `${overview.highest_package} LPA` : "N/A"}</div>
            </div>
            <div>
              <div className="text-blue-200 text-xs">Companies Visited</div>
              <div className="text-2xl font-bold">{overview.companies_count || campaigns.length}</div>
            </div>
            <div>
              <div className="text-blue-200 text-xs">Selected Students</div>
              <div className="text-2xl font-bold">{overview.selected_count || 0}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
