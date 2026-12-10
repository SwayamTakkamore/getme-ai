"use client";
import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { applicationApi, notificationApi, interviewApi, studentApi } from "@/lib/api";
import Link from "next/link";

export default function StudentDashboard() {
  const { user, token } = useAuth();
  const [apps, setApps] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [interviews, setInterviews] = useState<any[]>([]);
  const [prediction, setPrediction] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    Promise.all([
      applicationApi.myApplications(token).catch(() => []),
      notificationApi.list(token, false).catch(() => []),
      studentApi.prediction(token).catch(() => null),
    ]).then(([a, n, p]) => {
      setApps(Array.isArray(a) ? a : []);
      setNotifications(Array.isArray(n) ? n : []);
      setPrediction(p);
      setLoading(false);
    });
  }, [token]);

  const markRead = async (id: number) => {
    if (!token) return;
    await notificationApi.markRead(token, id);
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
  };

  const markAllRead = async () => {
    if (!token) return;
    await notificationApi.markAllRead(token);
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin w-8 h-8 border-4 border-black border-t-[#4361ee] rounded-full" /></div>;

  const unreadCount = notifications.filter(n => !n.is_read).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-black uppercase">Welcome, {user?.full_name} 👋</h1>
        <p className="text-gray-600 mt-1 font-medium">Your placement dashboard at a glance</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white border-3 border-black shadow-[6px_6px_0_#1a1a1a] p-5">
          <div className="text-sm font-bold text-gray-500 uppercase tracking-wide">Applications</div>
          <div className="text-2xl font-black text-black mt-1">{apps.length}</div>
        </div>
        <div className="bg-white border-3 border-black shadow-[6px_6px_0_#06d6a0] p-5">
          <div className="text-sm font-bold text-gray-500 uppercase tracking-wide">Shortlisted</div>
          <div className="text-2xl font-black text-[#06d6a0] mt-1">{apps.filter(a => a.status === "shortlisted" || a.status === "selected").length}</div>
        </div>
        <div className="bg-white border-3 border-black shadow-[6px_6px_0_#ffbe0b] p-5">
          <div className="text-sm font-bold text-gray-500 uppercase tracking-wide">Pending</div>
          <div className="text-2xl font-black text-[#fb5607] mt-1">{apps.filter(a => a.status === "applied" || a.status === "in_progress").length}</div>
        </div>
        <div className="bg-white border-3 border-black shadow-[6px_6px_0_#4361ee] p-5">
          <div className="text-sm font-bold text-gray-500 uppercase tracking-wide">Placement Score</div>
          <div className="text-2xl font-black text-[#4361ee] mt-1">{prediction?.placement_probability != null ? `${Math.round(prediction.placement_probability)}%` : "N/A"}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Applications */}
        <div className="bg-white border-3 border-black shadow-[6px_6px_0_#1a1a1a] p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-black text-black uppercase">Recent Applications</h2>
            <Link href="/student/drives" className="text-sm text-[#4361ee] hover:text-[#7209b7] font-bold">View All →</Link>
          </div>
          {apps.length === 0 ? (
            <p className="text-gray-500 text-sm py-8 text-center font-medium">No applications yet. <Link href="/student/drives" className="text-[#4361ee] font-bold">Browse Drives</Link></p>
          ) : (
            <div className="space-y-3">
              {apps.slice(0, 5).map((app: any) => (
                <div key={app.id} className="flex items-center justify-between p-3 bg-white border-2 border-black shadow-[3px_3px_0_#1a1a1a]">
                  <div>
                    <div className="font-bold text-black text-sm">{app.campaign_company_name || "Company"}</div>
                    <div className="text-xs text-gray-500 font-medium">{app.campaign_role_title || "Role"}</div>
                  </div>
                  <span className={`px-2.5 py-1 text-xs font-bold border-2 border-black ${
                    app.status === "selected" ? "bg-[#06d6a0] text-black" :
                    app.status === "rejected" ? "bg-[#f72585] text-white" :
                    app.status === "shortlisted" ? "bg-[#4361ee] text-white" :
                    "bg-[#ffbe0b] text-black"
                  }`}>{app.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Notifications */}
        <div className="bg-white border-3 border-black shadow-[6px_6px_0_#1a1a1a] p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-black text-black uppercase">
              Notifications {unreadCount > 0 && <span className="ml-2 px-2 py-0.5 text-xs bg-[#f72585] text-white border-2 border-black">{unreadCount}</span>}
            </h2>
            {unreadCount > 0 && <button onClick={markAllRead} className="text-sm text-[#4361ee] hover:text-[#7209b7] font-bold">Mark all read</button>}
          </div>
          {notifications.length === 0 ? (
            <p className="text-gray-500 text-sm py-8 text-center font-medium">No notifications</p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {notifications.slice(0, 8).map((n: any) => (
                <div key={n.id} onClick={() => !n.is_read && markRead(n.id)} className={`p-3 border-2 cursor-pointer transition-all ${n.is_read ? "bg-white border-gray-300" : "bg-[#ffbe0b] border-black shadow-[3px_3px_0_#1a1a1a] hover:shadow-[4px_4px_0_#1a1a1a]"}`}>
                  <div className="text-sm text-black font-bold">{n.title}</div>
                  <div className="text-xs text-gray-600 mt-0.5 font-medium">{n.message}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* AI Prediction Card */}
      {prediction && (
        <div className="bg-[#4361ee] border-3 border-black shadow-[6px_6px_0_#1a1a1a] p-6 text-white">
          <h2 className="text-lg font-black mb-2 uppercase">🔮 AI Placement Prediction</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
            <div>
              <div className="text-blue-200 text-xs font-bold uppercase">Placement Probability</div>
              <div className="text-2xl font-black">{Math.round(prediction.placement_probability)}%</div>
            </div>
            <div>
              <div className="text-blue-200 text-xs font-bold uppercase">Confidence</div>
              <div className="text-2xl font-black capitalize">{prediction.confidence}</div>
            </div>
            <div>
              <div className="text-blue-200 text-xs font-bold uppercase">Top Factor</div>
              <div className="text-lg font-black">{prediction.factors?.[0]?.factor || "N/A"}</div>
            </div>
            <div>
              <div className="text-blue-200 text-xs font-bold uppercase">Suggestion</div>
              <div className="text-sm font-medium">{prediction.suggestions?.[0] || "Complete your profile"}</div>
            </div>
          </div>
          <Link href="/student/recommendations" className="inline-block mt-4 px-4 py-2 bg-[#ffbe0b] text-black border-2 border-black shadow-[3px_3px_0_#1a1a1a] text-sm font-bold hover:shadow-[4px_4px_0_#1a1a1a] hover:-translate-x-px hover:-translate-y-px transition-all">
            View Full Analysis →
          </Link>
        </div>
      )}
    </div>
  );
}
