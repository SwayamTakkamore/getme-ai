"use client";
import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { adminApi, analyticsApi } from "@/lib/api";
import Link from "next/link";

export default function AdminDashboard() {
  const { token } = useAuth();
  const [stats, setStats] = useState<any>(null);
  const [overview, setOverview] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    Promise.all([
      adminApi.stats(token).catch(() => null),
      analyticsApi.overview(token).catch(() => null),
    ]).then(([s, o]) => {
      setStats(s);
      setOverview(o);
      setLoading(false);
    });
  }, [token]);

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin w-8 h-8 border-4 border-black border-t-[#4361ee]" /></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-black">Admin Dashboard</h1>
        <p className="text-gray-600 mt-1">System overview and management</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Total Users", value: stats?.total_users || 0, color: "text-black" },
          { label: "Students", value: stats?.students || 0, color: "text-[#4361ee]" },
          { label: "Recruiters", value: stats?.recruiters || 0, color: "text-purple-600" },
          { label: "Campaigns", value: overview?.active_campaigns || 0, color: "text-[#06d6a0]" },
        ].map((s, i) => (
          <div key={i} className="bg-white border-2 border-black p-5 shadow-[6px_6px_0_#1a1a1a]">
            <div className="text-sm text-gray-500">{s.label}</div>
            <div className={`text-2xl font-bold mt-1 ${s.color}`}>{s.value}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Quick Actions */}
        <div className="bg-white border-2 border-black p-6 shadow-[6px_6px_0_#1a1a1a]">
          <h2 className="text-lg font-black text-black uppercase mb-4">Quick Actions</h2>
          <div className="space-y-3">
            <Link href="/admin/users" className="flex items-center gap-3 p-4 bg-[#ffbe0b] border border-blue-100 hover:from-blue-100 hover:to-purple-100 transition-all">
              <span className="text-2xl">👥</span>
              <div>
                <div className="font-bold text-black text-sm">Manage Users</div>
                <div className="text-xs text-gray-500">View, edit, or deactivate user accounts</div>
              </div>
            </Link>
            <Link href="/admin/audit" className="flex items-center gap-3 p-4 bg-[#ffbe0b]/20 border-2 border-black shadow-[3px_3px_0_#1a1a1a] hover:bg-[#ffbe0b]/40 transition-all">
              <span className="text-2xl">📜</span>
              <div>
                <div className="font-bold text-black text-sm">Audit Logs</div>
                <div className="text-xs text-gray-500">Track all system activities</div>
              </div>
            </Link>
          </div>
        </div>

        {/* System Info */}
        <div className="bg-white border-2 border-black p-6 shadow-[6px_6px_0_#1a1a1a]">
          <h2 className="text-lg font-black text-black uppercase mb-4">System Info</h2>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between p-3 bg-white"><span className="text-gray-600">Platform</span><span className="font-medium">GetMe.ai v1.0</span></div>
            <div className="flex justify-between p-3 bg-white"><span className="text-gray-600">Backend</span><span className="font-medium">FastAPI + SQLite</span></div>
            <div className="flex justify-between p-3 bg-white"><span className="text-gray-600">Frontend</span><span className="font-medium">Next.js 16.0.10</span></div>
            <div className="flex justify-between p-3 bg-white"><span className="text-gray-600">AI Features</span><span className="font-medium text-[#06d6a0]">Active</span></div>
          </div>
        </div>
      </div>

      {/* Role Distribution */}
      {stats && (
        <div className="bg-[#4361ee] p-6 shadow-[6px_6px_0_#1a1a1a] text-white">
          <h2 className="text-lg font-semibold mb-4">👥 User Distribution</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white/20 border-2 border-white/40 p-4 text-center">
              <div className="text-3xl font-bold">{stats.students || 0}</div>
              <div className="text-blue-200 text-sm mt-1">Students</div>
            </div>
            <div className="bg-white/20 border-2 border-white/40 p-4 text-center">
              <div className="text-3xl font-bold">{stats.recruiters || 0}</div>
              <div className="text-blue-200 text-sm mt-1">Recruiters</div>
            </div>
            <div className="bg-white/20 border-2 border-white/40 p-4 text-center">
              <div className="text-3xl font-bold">{stats.tpos || 0}</div>
              <div className="text-blue-200 text-sm mt-1">TPOs</div>
            </div>
            <div className="bg-white/20 border-2 border-white/40 p-4 text-center">
              <div className="text-3xl font-bold">{stats.admins || 0}</div>
              <div className="text-blue-200 text-sm mt-1">Admins</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
