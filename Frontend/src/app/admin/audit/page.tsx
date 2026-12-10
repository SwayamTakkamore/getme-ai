"use client";
import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { adminApi } from "@/lib/api";

export default function AdminAuditPage() {
  const { token } = useAuth();
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [limit, setLimit] = useState(50);

  useEffect(() => {
    if (!token) return;
    adminApi.auditLogs(token, limit).then(l => {
      setLogs(Array.isArray(l) ? l : []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [token, limit]);

  const filtered = logs.filter(l => {
    if (!search) return true;
    const s = search.toLowerCase();
    return l.action?.toLowerCase().includes(s) || l.entity_type?.toLowerCase().includes(s) || l.user_email?.toLowerCase().includes(s) || l.details?.toLowerCase().includes(s);
  });

  const actionColors: Record<string, string> = {
    create: "bg-[#06d6a0] text-black border-2 border-black",
    update: "bg-[#4361ee] text-white border-2 border-black",
    delete: "bg-[#f72585] text-white border-2 border-black",
    login: "bg-[#ffbe0b] text-black border-2 border-black",
    register: "bg-[#7209b7] text-white border-2 border-black",
  };

  const getActionColor = (action: string) => {
    const key = Object.keys(actionColors).find(k => action?.toLowerCase().includes(k));
    return key ? actionColors[key] : "bg-gray-200 text-black border-2 border-black";
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin w-8 h-8 border-4 border-black border-t-[#4361ee]" /></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-black">Audit Logs</h1>
        <p className="text-gray-600 mt-1">Track all platform activities</p>
      </div>

      <div className="flex flex-col md:flex-row gap-3">
        <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search actions, entities, users..." className="flex-1 px-4 py-2.5 border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-white focus:shadow-[5px_5px_0_#4361ee] focus:border-[#4361ee] outline-none text-sm" />
        <select value={limit} onChange={e => setLimit(Number(e.target.value))} aria-label="Log limit" className="px-4 py-2.5 border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-white text-sm">
          <option value={25}>Last 25</option>
          <option value={50}>Last 50</option>
          <option value={100}>Last 100</option>
          <option value={200}>Last 200</option>
        </select>
      </div>

      <div className="bg-white border-2 border-black shadow-[6px_6px_0_#1a1a1a] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left px-5 py-3 text-xs font-bold text-gray-500 uppercase">Time</th>
                <th className="text-left px-5 py-3 text-xs font-bold text-gray-500 uppercase">User</th>
                <th className="text-left px-5 py-3 text-xs font-bold text-gray-500 uppercase">Action</th>
                <th className="text-left px-5 py-3 text-xs font-bold text-gray-500 uppercase">Entity</th>
                <th className="text-left px-5 py-3 text-xs font-bold text-gray-500 uppercase">Details</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((log: any, i: number) => (
                <tr key={log.id || i} className="border-b border-gray-50 hover:bg-white transition-all">
                  <td className="px-5 py-3 text-xs text-gray-500 whitespace-nowrap">
                    {log.created_at ? new Date(log.created_at).toLocaleString() : "—"}
                  </td>
                  <td className="px-5 py-3">
                    <div className="text-sm font-bold text-black">{log.user_email || log.user_name || `User #${log.user_id}`}</div>
                  </td>
                  <td className="px-5 py-3">
                    <span className={`px-2.5 py-1 text-xs font-bold ${getActionColor(log.action)}`}>
                      {log.action}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <span className="text-sm text-gray-700">{log.entity_type}{log.entity_id ? ` #${log.entity_id}` : ""}</span>
                  </td>
                  <td className="px-5 py-3">
                    <span className="text-xs text-gray-500 truncate max-w-xs block">{log.details || "—"}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && <div className="text-center py-12 text-gray-500 text-sm">No audit logs found</div>}
      </div>

      <div className="text-sm text-gray-500 text-center">Showing {filtered.length} of {logs.length} logs</div>
    </div>
  );
}
