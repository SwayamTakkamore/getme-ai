"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/auth";
import { institutionApi, companyApi } from "@/lib/api";

export default function RegisterPage() {
  const { register, user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ email: "", password: "", confirmPassword: "", full_name: "", role: "student", institution_id: 1, company_name: "", branch: "", degree: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [institutions, setInstitutions] = useState<any[]>([]);
  const [companies, setCompanies] = useState<any[]>([]);

  useEffect(() => { if (user) router.push(`/${user.role}`); }, [user, router]);
  useEffect(() => {
    institutionApi.list().then(setInstitutions).catch(() => {});
    companyApi.list().then(setCompanies).catch(() => {});
  }, []);

  const set = (field: string, value: string | number) => setForm(p => ({ ...p, [field]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!form.email || !form.password || !form.full_name) { setError("Name, email, and password are required"); return; }
    if (form.password !== form.confirmPassword) { setError("Passwords do not match"); return; }
    if (form.password.length < 6) { setError("Password must be at least 6 characters"); return; }
    if (form.role === "recruiter" && !form.company_name) { setError("Please select your company"); return; }
    setLoading(true);
    try {
      await register({ email: form.email, password: form.password, full_name: form.full_name, role: form.role, institution_id: form.role !== "recruiter" ? form.institution_id : undefined, company_name: form.role === "recruiter" ? form.company_name : undefined, branch: form.branch || undefined, degree: form.degree || undefined });
    } catch (err: any) {
      setError(err.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) return <div className="min-h-screen flex items-center justify-center"><div className="animate-spin w-8 h-8 border-4 border-black border-t-[#4361ee] rounded-full" /></div>;

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2 mb-6">
            <div className="w-10 h-10 bg-[#4361ee] border-2 border-black shadow-[3px_3px_0_#1a1a1a] flex items-center justify-center">
              <span className="text-white font-black text-xl">G</span>
            </div>
            <span className="text-2xl font-black text-black">GetMe.ai</span>
          </Link>
          <h1 className="text-2xl font-black text-black uppercase">Create your account</h1>
          <p className="text-gray-600 mt-1 font-medium">Join the AI-powered placement platform</p>
        </div>

        <div className="bg-white border-3 border-black shadow-[6px_6px_0_#1a1a1a] p-8">
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && <div className="p-3 bg-[#f72585] border-2 border-black shadow-[3px_3px_0_#1a1a1a] text-white text-sm font-bold">{error}</div>}

            <div>
              <label className="block text-sm font-bold text-black mb-1.5 uppercase tracking-wide">Full Name</label>
              <input type="text" value={form.full_name} onChange={e => set("full_name", e.target.value)} placeholder="John Doe" className="w-full px-4 py-2.5 border-2 border-black bg-white shadow-[3px_3px_0_#1a1a1a] focus:shadow-[5px_5px_0_#4361ee] focus:border-[#4361ee] outline-none transition-all text-sm" />
            </div>

            <div>
              <label className="block text-sm font-bold text-black mb-1.5 uppercase tracking-wide">Email</label>
              <input type="email" value={form.email} onChange={e => set("email", e.target.value)} placeholder="your@email.com" className="w-full px-4 py-2.5 border-2 border-black bg-white shadow-[3px_3px_0_#1a1a1a] focus:shadow-[5px_5px_0_#4361ee] focus:border-[#4361ee] outline-none transition-all text-sm" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-bold text-black mb-1.5 uppercase tracking-wide">Password</label>
                <input type="password" value={form.password} onChange={e => set("password", e.target.value)} placeholder="••••••••" className="w-full px-4 py-2.5 border-2 border-black bg-white shadow-[3px_3px_0_#1a1a1a] focus:shadow-[5px_5px_0_#4361ee] focus:border-[#4361ee] outline-none transition-all text-sm" />
              </div>
              <div>
                <label className="block text-sm font-bold text-black mb-1.5 uppercase tracking-wide">Confirm Password</label>
                <input type="password" value={form.confirmPassword} onChange={e => set("confirmPassword", e.target.value)} placeholder="••••••••" className="w-full px-4 py-2.5 border-2 border-black bg-white shadow-[3px_3px_0_#1a1a1a] focus:shadow-[5px_5px_0_#4361ee] focus:border-[#4361ee] outline-none transition-all text-sm" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-black mb-1.5 uppercase tracking-wide">I am a</label>
              <div className="grid grid-cols-3 gap-2">
                {["student", "recruiter", "tpo"].map(r => (
                  <button key={r} type="button" onClick={() => set("role", r)} className={`px-3 py-2 text-xs font-bold border-2 border-black transition-all capitalize ${form.role === r ? "bg-[#4361ee] text-white shadow-[3px_3px_0_#1a1a1a]" : "bg-white text-black shadow-[2px_2px_0_#1a1a1a] hover:bg-[#ffbe0b]"}`}>
                    {r === "tpo" ? "TPO" : r}
                  </button>
                ))}
              </div>
            </div>

            {form.role !== "recruiter" && institutions.length > 0 && (
              <div>
                <label className="block text-sm font-bold text-black mb-1.5 uppercase tracking-wide">Institution</label>
                <select value={form.institution_id} onChange={e => set("institution_id", parseInt(e.target.value))} aria-label="Institution" className="w-full px-4 py-2.5 border-2 border-black bg-white shadow-[3px_3px_0_#1a1a1a] focus:shadow-[5px_5px_0_#4361ee] focus:border-[#4361ee] outline-none transition-all text-sm">
                  {institutions.map((inst: any) => (
                    <option key={inst.id} value={inst.id}>{inst.name}</option>
                  ))}
                </select>
              </div>
            )}

            {form.role === "recruiter" && (
              <div>
                <label className="block text-sm font-bold text-black mb-1.5 uppercase tracking-wide">Company *</label>
                {companies.length > 0 ? (
                  <select value={form.company_name} onChange={e => set("company_name", e.target.value)} aria-label="Company" className="w-full px-4 py-2.5 border-2 border-black bg-white shadow-[3px_3px_0_#1a1a1a] focus:shadow-[5px_5px_0_#4361ee] focus:border-[#4361ee] outline-none transition-all text-sm">
                    <option value="">Select your company...</option>
                    {companies.map((c: any) => (
                      <option key={c.id} value={c.name}>{c.name}{c.industry ? ` (${c.industry})` : ""}</option>
                    ))}
                  </select>
                ) : (
                  <div className="p-3 bg-[#ffbe0b] border-2 border-black shadow-[3px_3px_0_#1a1a1a] text-black text-sm font-bold">
                    ⚠️ No companies available yet. Ask your admin to add your company first.
                  </div>
                )}
              </div>
            )}

            {form.role === "student" && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-bold text-black mb-1.5 uppercase tracking-wide">Branch</label>
                  <input type="text" value={form.branch} onChange={e => set("branch", e.target.value)} placeholder="e.g. CSE" className="w-full px-4 py-2.5 border-2 border-black bg-white shadow-[3px_3px_0_#1a1a1a] focus:shadow-[5px_5px_0_#4361ee] focus:border-[#4361ee] outline-none transition-all text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-black mb-1.5 uppercase tracking-wide">Degree</label>
                  <input type="text" value={form.degree} onChange={e => set("degree", e.target.value)} placeholder="e.g. B.Tech" className="w-full px-4 py-2.5 border-2 border-black bg-white shadow-[3px_3px_0_#1a1a1a] focus:shadow-[5px_5px_0_#4361ee] focus:border-[#4361ee] outline-none transition-all text-sm" />
                </div>
              </div>
            )}

            <button type="submit" disabled={loading || (form.role === "recruiter" && companies.length === 0)} className="w-full py-2.5 text-sm font-bold text-white bg-[#4361ee] border-2 border-black shadow-[4px_4px_0_#1a1a1a] hover:shadow-[5px_5px_0_#1a1a1a] hover:-translate-x-px hover:-translate-y-px active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0_#1a1a1a] transition-all disabled:opacity-50 mt-2">
              {loading ? "Creating account..." : "Create Account"}
            </button>
          </form>
          <p className="text-center text-sm text-gray-600 mt-6 font-medium">
            Already have an account? <Link href="/login" className="text-[#4361ee] font-bold hover:text-[#7209b7]">Sign In</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
