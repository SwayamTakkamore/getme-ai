"use client";
import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { adminApi } from "@/lib/api";

export default function AdminUsersPage() {
  const { token } = useAuth();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [updating, setUpdating] = useState<number | null>(null);

  useEffect(() => {
    if (!token) return;
    adminApi.users(token).then(u => {
      setUsers(Array.isArray(u) ? u : []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [token]);

  const toggleActive = async (userId: number, currentActive: boolean) => {
    if (!token) return;
    setUpdating(userId);
    try {
      await adminApi.updateUser(token, userId, { is_active: !currentActive });
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, is_active: !currentActive } : u));
    } catch (err: any) {
      alert(err.message || "Failed to update");
    } finally {
      setUpdating(null);
    }
  };

  const changeRole = async (userId: number, newRole: string) => {
    if (!token) return;
    setUpdating(userId);
    try {
      await adminApi.updateUser(token, userId, { role: newRole });
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, role: newRole } : u));
    } catch (err: any) {
      alert(err.message || "Failed to update");
    } finally {
      setUpdating(null);
    }
  };

  const filtered = users.filter(u => {
    const matchSearch = !search || u.full_name?.toLowerCase().includes(search.toLowerCase()) || u.email?.toLowerCase().includes(search.toLowerCase());
    const matchRole = roleFilter === "all" || u.role === roleFilter;
    return matchSearch && matchRole;
  });

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin w-8 h-8 border-4 border-black border-t-[#4361ee]" /></div>;

  const roleColors: Record<string, string> = {
    admin: "bg-[#f72585] text-white border-2 border-black",
    tpo: "bg-[#ffbe0b] text-black border-2 border-black",
    recruiter: "bg-[#7209b7] text-white border-2 border-black",
    student: "bg-[#4361ee] text-white border-2 border-black",
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-black">User Management</h1>
        <p className="text-gray-600 mt-1">Manage all platform users</p>
      </div>

      <div className="flex flex-col md:flex-row gap-3">
        <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name or email..." className="flex-1 px-4 py-2.5 border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-white focus:shadow-[5px_5px_0_#4361ee] focus:border-[#4361ee] outline-none text-sm" />
        <div className="flex gap-2">
          {["all", "student", "recruiter", "tpo", "admin"].map(r => (
            <button key={r} onClick={() => setRoleFilter(r)} className={`px-4 py-2 text-xs font-bold border transition-all capitalize ${roleFilter === r ? "bg-[#4361ee] text-white border-black" : "bg-white text-gray-700 border-gray-200 hover:border-black"}`}>{r}</button>
          ))}
        </div>
      </div>

      <div className="bg-white border-2 border-black shadow-[6px_6px_0_#1a1a1a] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left px-5 py-3 text-xs font-bold text-gray-500 uppercase">User</th>
                <th className="text-left px-5 py-3 text-xs font-bold text-gray-500 uppercase">Role</th>
                <th className="text-left px-5 py-3 text-xs font-bold text-gray-500 uppercase">Status</th>
                <th className="text-right px-5 py-3 text-xs font-bold text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u: any) => (
                <tr key={u.id} className="border-b border-gray-50 hover:bg-white transition-all">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 bg-[#4361ee] flex items-center justify-center text-white text-sm font-bold">{u.full_name?.[0] || "?"}</div>
                      <div>
                        <div className="font-bold text-black text-sm">{u.full_name}</div>
                        <div className="text-xs text-gray-500">{u.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    <select value={u.role} onChange={e => changeRole(u.id, e.target.value)} disabled={updating === u.id} aria-label="User role" className={`px-2.5 py-1 text-xs font-bold border-0 ${roleColors[u.role] || "bg-gray-200 text-black border-2 border-black"}`}>
                      <option value="student">Student</option>
                      <option value="recruiter">Recruiter</option>
                      <option value="tpo">TPO</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                  <td className="px-5 py-3">
                    <span className={`px-2.5 py-1 text-xs font-bold ${u.is_active ? "bg-[#06d6a0] text-black border-2 border-black" : "bg-[#f72585] text-white border-2 border-black"}`}>
                      {u.is_active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button onClick={() => toggleActive(u.id, u.is_active)} disabled={updating === u.id} className={`px-3 py-1.5 text-xs font-bold border transition-all ${u.is_active ? "text-[#f72585] bg-[#f72585]/20 border-[#f72585] hover:bg-[#f72585]/20" : "text-[#06d6a0] bg-[#06d6a0]/20 border-[#06d6a0] hover:bg-emerald-100"}`}>
                      {updating === u.id ? "..." : u.is_active ? "Deactivate" : "Activate"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && <div className="text-center py-12 text-gray-500 text-sm">No users found</div>}
      </div>
    </div>
  );
}
