"use client";
import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { DashboardLayout } from "@/components/sidebar";
import { recruiterApi } from "@/lib/api";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

const COLORS = ["#4361ee", "#f72585", "#06d6a0", "#ffbe0b", "#7209b7", "#ff6b35", "#1b9aaa"];

export default function RecruiterAnalyticsPage() {
  const { token } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    recruiterApi.analytics(token).then(setData).catch(() => {}).finally(() => setLoading(false));
  }, [token]);

  if (loading) return (
    <DashboardLayout>
      <div className="flex items-center justify-center h-64"><div className="animate-spin w-10 h-10 border-4 border-black border-t-[#4361ee]" /></div>
    </DashboardLayout>
  );

  if (!data) return (
    <DashboardLayout>
      <div className="bg-white border-3 border-black p-12 shadow-[6px_6px_0_#1a1a1a] text-center text-gray-500 font-bold">Failed to load analytics</div>
    </DashboardLayout>
  );

  const funnelData = Object.entries(data.status_funnel || {}).map(([name, value]) => ({ name, value }));
  const scoreDistData = Object.entries(data.score_distribution || {}).map(([range, count]) => ({ range, count }));
  const deptData = (data.department_breakdown || []).map((d: any) => ({ name: d.department, total: d.total, selected: d.selected, avg: d.avg_score }));

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-[#06d6a0] border-3 border-black p-6 shadow-[6px_6px_0_#1a1a1a]">
          <h1 className="text-2xl font-black text-black">📈 Recruiter Analytics</h1>
          <p className="text-sm text-black/70 mt-1">Student pipeline analytics across your campaigns</p>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            { label: "Campaigns", value: data.total_campaigns, color: "bg-[#4361ee]", text: "text-white" },
            { label: "Applications", value: data.total_applications, color: "bg-[#7209b7]", text: "text-white" },
            { label: "Shortlisted", value: data.shortlisted, color: "bg-[#ffbe0b]", text: "text-black" },
            { label: "Selected", value: data.selected, color: "bg-[#06d6a0]", text: "text-black" },
            { label: "Rejected", value: data.rejected, color: "bg-[#f72585]", text: "text-white" },
            { label: "Selection %", value: `${data.selection_rate}%`, color: "bg-black", text: "text-white" },
          ].map(card => (
            <div key={card.label} className={`${card.color} border-3 border-black p-4 shadow-[6px_6px_0_#1a1a1a]`}>
              <div className={`text-2xl font-black ${card.text}`}>{card.value}</div>
              <div className={`text-xs font-bold ${card.text} opacity-80 uppercase`}>{card.label}</div>
            </div>
          ))}
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Pipeline Funnel */}
          <div className="bg-white border-3 border-black p-5 shadow-[6px_6px_0_#1a1a1a]">
            <h2 className="text-sm font-black text-black uppercase mb-4 border-b-2 border-black pb-2">Application Pipeline</h2>
            {funnelData.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={funnelData} layout="vertical" margin={{ left: 80 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis dataKey="name" type="category" tick={{ fontSize: 11, fontWeight: 700 }} />
                  <Tooltip formatter={(v: any) => [v, "Count"]} />
                  <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                    {funnelData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : <p className="text-sm text-gray-400 text-center py-12">No pipeline data</p>}
          </div>

          {/* Score Distribution */}
          <div className="bg-white border-3 border-black p-5 shadow-[6px_6px_0_#1a1a1a]">
            <h2 className="text-sm font-black text-black uppercase mb-4 border-b-2 border-black pb-2">Score Distribution</h2>
            {scoreDistData.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={scoreDistData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="range" tick={{ fontSize: 11, fontWeight: 700 }} />
                  <YAxis />
                  <Tooltip formatter={(v: any) => [v, "Students"]} />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {scoreDistData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : <p className="text-sm text-gray-400 text-center py-12">No score data</p>}
          </div>
        </div>

        {/* Department Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border-3 border-black p-5 shadow-[6px_6px_0_#1a1a1a]">
            <h2 className="text-sm font-black text-black uppercase mb-4 border-b-2 border-black pb-2">Department Breakdown</h2>
            {deptData.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={deptData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fontWeight: 700 }} />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="total" fill="#4361ee" name="Total" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="selected" fill="#06d6a0" name="Selected" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <p className="text-sm text-gray-400 text-center py-12">No department data</p>}
          </div>

          {/* Status Pie */}
          <div className="bg-white border-3 border-black p-5 shadow-[6px_6px_0_#1a1a1a]">
            <h2 className="text-sm font-black text-black uppercase mb-4 border-b-2 border-black pb-2">Status Distribution</h2>
            {funnelData.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie data={funnelData.filter((d: any) => d.value > 0)} cx="50%" cy="50%" outerRadius={100} dataKey="value" label={({ name, percent }: any) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                    {funnelData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v: any, name: any) => [v, name]} />
                </PieChart>
              </ResponsiveContainer>
            ) : <p className="text-sm text-gray-400 text-center py-12">No status data</p>}
          </div>
        </div>

        {/* Campaign Table */}
        <div className="bg-white border-3 border-black p-5 shadow-[6px_6px_0_#1a1a1a]">
          <h2 className="text-sm font-black text-black uppercase mb-4 border-b-2 border-black pb-2">Campaign Performance</h2>
          {(data.campaign_stats || []).length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-black text-white">
                    <th className="text-left p-3 font-black">Campaign</th>
                    <th className="text-center p-3 font-black">Status</th>
                    <th className="text-center p-3 font-black">Apps</th>
                    <th className="text-center p-3 font-black">Avg Score</th>
                    <th className="text-center p-3 font-black">Selected</th>
                    <th className="text-center p-3 font-black">Rejected</th>
                  </tr>
                </thead>
                <tbody>
                  {(data.campaign_stats || []).map((c: any) => (
                    <tr key={c.id} className="border-b-2 border-black hover:bg-[#f0e6d3] transition-colors">
                      <td className="p-3 font-bold text-black">{c.name}</td>
                      <td className="p-3 text-center"><span className={`px-2 py-0.5 text-xs font-black border-2 border-black ${c.status === "active" ? "bg-[#06d6a0]" : c.status === "completed" ? "bg-[#4361ee] text-white" : "bg-[#ffbe0b]"}`}>{c.status}</span></td>
                      <td className="p-3 text-center font-bold">{c.total_applications}</td>
                      <td className="p-3 text-center font-bold">{c.avg_score}</td>
                      <td className="p-3 text-center"><span className="px-2 py-0.5 text-xs font-black bg-[#06d6a0] border border-black">{c.selected}</span></td>
                      <td className="p-3 text-center"><span className="px-2 py-0.5 text-xs font-black bg-[#f72585] text-white border border-black">{c.rejected}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="text-sm text-gray-400 text-center py-8">No campaigns yet</p>}
        </div>
      </div>
    </DashboardLayout>
  );
}
