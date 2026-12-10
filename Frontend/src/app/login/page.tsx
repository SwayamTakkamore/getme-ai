"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/auth";

export default function LoginPage() {
  const { login, user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) router.push(`/${user.role}`);
  }, [user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!email || !password) { setError("All fields are required"); return; }
    setLoading(true);
    try {
      await login(email, password);
    } catch (err: any) {
      setError(err.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) return <div className="min-h-screen flex items-center justify-center"><div className="animate-spin w-8 h-8 border-4 border-black border-t-[#4361ee] rounded-full" /></div>;

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2 mb-6">
            <div className="w-10 h-10 bg-[#4361ee] border-2 border-black shadow-[3px_3px_0_#1a1a1a] flex items-center justify-center">
              <span className="text-white font-black text-xl">G</span>
            </div>
            <span className="text-2xl font-black text-black">GetMe.ai</span>
          </Link>
          <h1 className="text-2xl font-black text-black uppercase">Welcome back</h1>
          <p className="text-gray-600 mt-1 font-medium">Sign in to your account</p>
        </div>

        <div className="bg-white border-3 border-black shadow-[6px_6px_0_#1a1a1a] p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && <div className="p-3 bg-[#f72585] border-2 border-black shadow-[3px_3px_0_#1a1a1a] text-white text-sm font-bold">{error}</div>}
            <div>
              <label className="block text-sm font-bold text-black mb-1.5 uppercase tracking-wide">Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="your@email.com" className="w-full px-4 py-2.5 border-2 border-black bg-white shadow-[3px_3px_0_#1a1a1a] focus:shadow-[5px_5px_0_#4361ee] focus:border-[#4361ee] outline-none transition-all text-sm" />
            </div>
            <div>
              <label className="block text-sm font-bold text-black mb-1.5 uppercase tracking-wide">Password</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" className="w-full px-4 py-2.5 border-2 border-black bg-white shadow-[3px_3px_0_#1a1a1a] focus:shadow-[5px_5px_0_#4361ee] focus:border-[#4361ee] outline-none transition-all text-sm" />
            </div>
            <button type="submit" disabled={loading} className="w-full py-2.5 text-sm font-bold text-white bg-[#4361ee] border-2 border-black shadow-[4px_4px_0_#1a1a1a] hover:shadow-[5px_5px_0_#1a1a1a] hover:-translate-x-px hover:-translate-y-px active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0_#1a1a1a] transition-all disabled:opacity-50">
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>
          <p className="text-center text-sm text-gray-600 mt-6 font-medium">
            Don&apos;t have an account? <Link href="/register" className="text-[#4361ee] font-bold hover:text-[#7209b7]">Register</Link>
          </p>
        </div>


      </div>
    </div>
  );
}
