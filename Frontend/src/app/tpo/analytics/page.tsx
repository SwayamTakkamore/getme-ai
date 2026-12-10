"use client";
import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { analyticsApi } from "@/lib/api";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell, AreaChart, Area,
} from "recharts";

const COLORS = ["#4361ee", "#f72585", "#06d6a0", "#ffbe0b", "#7209b7", "#fb5607", "#3a0ca3", "#4cc9f0"];

export default function TpoAnalyticsPage() {
  const { token } = useAuth();
  const [overview, setOverview] = useState<any>(null);
  const [departments, setDepartments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    Promise.all([
      analyticsApi.overview(token).catch(() => null),
      analyticsApi.departments(token).catch(() => []),
    ]).then(([o, d]) => {
      setOverview(o);
      setDepartments(Array.isArray(d) ? d : []);
      setLoading(false);
    });
  }, [token]);

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin w-8 h-8 border-4 border-black border-t-[#4361ee]" /></div>;

  // Chart data
  const deptChartData = departments.map((d: any) => ({
    name: (d.department_name || d.name || "Dept").substring(0, 12),
    Students: d.total_students || 0,
    Placed: d.placed_count || 0,
    rate: d.placement_rate || 0,
  }));

  const pieData = overview ? [
    { name: "Placed", value: overview.selected_count || 0 },
    { name: "Unplaced", value: Math.max(0, (overview.total_students || 0) - (overview.selected_count || 0)) },
  ] : [];

  const pkgChartData = departments.map((d: any) => ({
    name: (d.department_name || d.name || "Dept").substring(0, 12),
    "Avg Package (LPA)": d.avg_package ? parseFloat(d.avg_package.toFixed(1)) : 0,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-black uppercase">Analytics Dashboard</h1>
        <p className="text-gray-600 mt-1 font-medium">Institutional placement analytics and insights</p>
      </div>

      {/* Overview Cards */}
      {overview && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "Total Students", value: overview.total_students || 0, color: "text-black", shadow: "#1a1a1a" },
            { label: "Active Campaigns", value: overview.active_campaigns || 0, color: "text-[#4361ee]", shadow: "#4361ee" },
            { label: "Applications", value: overview.total_applications || 0, color: "text-[#7209b7]", shadow: "#7209b7" },
            { label: "Placement Rate", value: overview.placement_rate ? `${overview.placement_rate.toFixed(1)}%` : "N/A", color: "text-[#06d6a0]", shadow: "#06d6a0" },
          ].map((stat, i) => (
            <div key={i} className="bg-white border-3 border-black p-5" style={{ boxShadow: `6px 6px 0 ${stat.shadow}` }}>
              <div className="text-xs text-gray-500 font-bold uppercase tracking-wide">{stat.label}</div>
              <div className={`text-3xl font-black mt-1 ${stat.color}`}>{stat.value}</div>
            </div>
          ))}
        </div>
      )}

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Department Placement Bar Chart */}
        <div className="lg:col-span-2 bg-white border-3 border-black p-6 shadow-[6px_6px_0_#1a1a1a]">
          <h2 className="text-lg font-black text-black uppercase mb-4">📊 Department Placements</h2>
          {deptChartData.length === 0 ? (
            <p className="text-gray-500 text-sm py-8 text-center font-medium">No department data</p>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={deptChartData} barCategoryGap="20%">
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fontWeight: 700 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ border: "2px solid #000", borderRadius: 0, boxShadow: "4px 4px 0 #000", fontWeight: 700 }} />
                <Legend wrapperStyle={{ fontWeight: 700, fontSize: 12 }} />
                <Bar dataKey="Students" fill="#ffbe0b" stroke="#000" strokeWidth={1} />
                <Bar dataKey="Placed" fill="#06d6a0" stroke="#000" strokeWidth={1} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Placement Pie Chart */}
        <div className="bg-white border-3 border-black p-6 shadow-[6px_6px_0_#f72585]">
          <h2 className="text-lg font-black text-black uppercase mb-4">🎯 Placement Split</h2>
          {pieData.length === 0 || pieData.every(p => p.value === 0) ? (
            <p className="text-gray-500 text-sm py-8 text-center font-medium">No placement data</p>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={90} paddingAngle={3} dataKey="value" stroke="#000" strokeWidth={2}>
                  {pieData.map((_, i) => <Cell key={i} fill={i === 0 ? "#06d6a0" : "#f72585"} />)}
                </Pie>
                <Tooltip contentStyle={{ border: "2px solid #000", borderRadius: 0, fontWeight: 700 }} />
                <Legend wrapperStyle={{ fontWeight: 700, fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Package Trend Area Chart */}
      {pkgChartData.length > 0 && (
        <div className="bg-white border-3 border-black p-6 shadow-[6px_6px_0_#4361ee]">
          <h2 className="text-lg font-black text-black uppercase mb-4">💰 Avg Package by Department</h2>
          <ResponsiveContainer width="100%" height={250}>
            <AreaChart data={pkgChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fontWeight: 700 }} />
              <YAxis tick={{ fontSize: 11 }} unit=" LPA" />
              <Tooltip contentStyle={{ border: "2px solid #000", borderRadius: 0, boxShadow: "4px 4px 0 #000", fontWeight: 700 }} />
              <Area type="monotone" dataKey="Avg Package (LPA)" fill="#4361ee" fillOpacity={0.3} stroke="#4361ee" strokeWidth={3} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Department-wise Detail Cards */}
      <div className="bg-white border-3 border-black p-6 shadow-[6px_6px_0_#1a1a1a]">
        <h2 className="text-lg font-black text-black uppercase mb-4">🏫 Department Details</h2>
        {departments.length === 0 ? (
          <p className="text-gray-500 text-sm py-8 text-center font-medium">No department data available</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {departments.map((d: any, i: number) => (
              <div key={i} className="p-4 bg-white border-2 border-black shadow-[3px_3px_0_#1a1a1a]">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-black text-black">{d.department_name || d.name || `Department ${i + 1}`}</h3>
                  <span className="text-sm font-black text-white bg-[#4361ee] px-2 py-0.5 border-2 border-black">{d.placement_rate ? `${d.placement_rate.toFixed(1)}%` : "N/A"}</span>
                </div>
                <div className="w-full bg-[#ffbe0b] border-2 border-black h-4 mb-2">
                  <div className="bg-[#06d6a0] h-full transition-all" style={{ width: `${Math.min(100, d.placement_rate || 0)}%` }} />
                </div>
                <div className="flex gap-4 text-xs text-gray-600 font-bold">
                  <span>👥 {d.total_students || 0}</span>
                  <span>✅ {d.placed_count || 0}</span>
                  <span>💰 {d.avg_package ? `${d.avg_package.toFixed(1)} LPA` : "N/A"}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Summary */}
      {overview && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white border-3 border-black p-6 shadow-[6px_6px_0_#ffbe0b]">
            <h3 className="font-black text-black mb-3 uppercase">💰 Package Statistics</h3>
            <div className="space-y-3">
              <div className="flex justify-between text-sm"><span className="text-gray-600 font-medium">Average Package</span><span className="font-black">{overview.avg_package ? `${overview.avg_package.toFixed(1)} LPA` : "N/A"}</span></div>
              <div className="flex justify-between text-sm"><span className="text-gray-600 font-medium">Highest Package</span><span className="font-black text-[#06d6a0]">{overview.highest_package ? `${overview.highest_package} LPA` : "N/A"}</span></div>
              <div className="flex justify-between text-sm"><span className="text-gray-600 font-medium">Median Package</span><span className="font-black">{overview.median_package ? `${overview.median_package} LPA` : "N/A"}</span></div>
            </div>
          </div>
          <div className="bg-white border-3 border-black p-6 shadow-[6px_6px_0_#06d6a0]">
            <h3 className="font-black text-black mb-3 uppercase">📈 Recruitment Summary</h3>
            <div className="space-y-3">
              <div className="flex justify-between text-sm"><span className="text-gray-600 font-medium">Companies Visited</span><span className="font-black">{overview.companies_count || 0}</span></div>
              <div className="flex justify-between text-sm"><span className="text-gray-600 font-medium">Total Offers</span><span className="font-black text-[#4361ee]">{overview.selected_count || 0}</span></div>
              <div className="flex justify-between text-sm"><span className="text-gray-600 font-medium">Unique Recruiters</span><span className="font-black">{overview.recruiter_count || 0}</span></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
