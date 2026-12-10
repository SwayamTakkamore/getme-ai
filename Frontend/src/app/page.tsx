"use client";
import Link from "next/link";
import { useAuth } from "@/lib/auth";
import { useRouter } from "next/navigation";
import { useEffect, Suspense, lazy } from "react";

const Spline = lazy(() => import("@splinetool/react-spline"));

const features = [
  { title: "AI Resume Scoring", desc: "Automated resume analysis against job descriptions with NLP-powered matching.", icon: "📄" },
  { title: "Block-Based Pipeline", desc: "Drag-and-drop hiring pipeline builder with 9 evaluation block types and 6 presets.", icon: "🧩" },
  { title: "Smart Assessments", desc: "MCQ and coding assessments with auto-grading and anti-cheating measures.", icon: "🧠" },
  { title: "Interview Scheduler", desc: "Automated slot booking with conflict detection and calendar sync.", icon: "📅" },
  { title: "Live Leaderboard", desc: "Real-time candidate rankings with blended AI + manual scoring.", icon: "🏆" },
  { title: "Placement Predictor", desc: "ML-driven placement probability prediction with factor analysis.", icon: "🔮" },
  { title: "Role Recommender", desc: "Skills-based role matching suggesting best-fit positions.", icon: "🎯" },
  { title: "TPO Analytics", desc: "Department-wise placement stats, trends, and institutional insights.", icon: "📊" },
];

const roles = [
  { role: "Student", desc: "Build your profile, apply to drives, take assessments, and track your placement journey.", color: "bg-[#4361ee]" },
  { role: "Recruiter", desc: "Create campaigns, build custom pipelines, evaluate candidates with AI assistance.", color: "bg-[#7209b7]" },
  { role: "TPO", desc: "Monitor institutional placement stats, manage drives, and generate reports.", color: "bg-[#06d6a0]" },
  { role: "Admin", desc: "Full platform management, user control, audit logs, and system configuration.", color: "bg-[#fb5607]" },
];

export default function LandingPage() {
  const { user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (user) {
      router.push(`/${user.role}`);
    }
  }, [user, router]);

  return (
    <div className="min-h-screen">
      {/* Navbar */}
      <nav className="fixed top-0 w-full z-50 bg-white border-b-3 border-black shadow-[0_4px_0_#1a1a1a]">
        <div className="max-w-7xl mx-auto flex items-center justify-between px-6 py-3">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-9 h-9 bg-[#4361ee] border-2 border-black shadow-[2px_2px_0_#1a1a1a] flex items-center justify-center">
              <span className="text-white font-black text-lg">G</span>
            </div>
            <span className="text-xl font-black text-black">GetMe.ai</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/login" className="px-4 py-2 text-sm font-bold text-black border-2 border-transparent hover:border-black hover:bg-[#ffbe0b] transition-all">Sign In</Link>
            <Link href="/register" className="px-5 py-2 text-sm font-bold text-white bg-[#4361ee] border-2 border-black shadow-[3px_3px_0_#1a1a1a] hover:shadow-[4px_4px_0_#1a1a1a] hover:-translate-x-px hover:-translate-y-px active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0_#1a1a1a] transition-all">Get Started</Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-28 pb-20 px-6 overflow-hidden">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          {/* Left — Text */}
          <div className="text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-[#ffbe0b] border-2 border-black shadow-[3px_3px_0_#1a1a1a] text-sm text-black font-bold mb-6">
              <span className="w-2 h-2 bg-[#f72585] border border-black animate-pulse" />
              AI-Powered Campus Placement Platform
            </div>
            <h1 className="text-5xl md:text-6xl font-black text-black leading-tight mb-6">
              Transform Campus<br />
              <span className="bg-[#4361ee] text-white px-2 border-2 border-black shadow-[4px_4px_0_#1a1a1a] inline-block mt-2">Placements with AI</span>
            </h1>
            <p className="text-lg text-gray-700 max-w-2xl mb-8 font-medium">
              GetMe.ai connects students, recruiters, and TPOs through an intelligent placement ecosystem.
              AI-driven scoring, modular pipelines, and real-time analytics — all in one platform.
            </p>
            <div className="flex items-center justify-center lg:justify-start gap-4">
              <Link href="/register" className="px-8 py-3.5 text-base font-bold text-white bg-[#4361ee] border-2 border-black shadow-[4px_4px_0_#1a1a1a] hover:shadow-[5px_5px_0_#1a1a1a] hover:-translate-x-px hover:-translate-y-px active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0_#1a1a1a] transition-all">
                Start Free →
              </Link>
              <Link href="/login" className="px-8 py-3.5 text-base font-bold text-black bg-white border-2 border-black shadow-[4px_4px_0_#1a1a1a] hover:shadow-[5px_5px_0_#1a1a1a] hover:-translate-x-px hover:-translate-y-px active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0_#1a1a1a] transition-all">
                Sign In
              </Link>
            </div>
          </div>

          {/* Right — Spline 3D Scene
          <div className="relative w-full h-[420px] md:h-[500px] lg:h-[540px]">
            <Suspense
              fallback={
                <div className="w-full h-full flex items-center justify-center">
                  <div className="w-16 h-16 border-4 border-black border-t-[#4361ee] rounded-full animate-spin" />
                </div>
              }
            >
              <Spline scene="/scene-clean (1).splinecode" className="w-full h-full" />
            </Suspense>
          </div> */}
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-20 px-6 bg-white border-y-3 border-black">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-black text-black text-center mb-4 uppercase">Platform Features</h2>
          <p className="text-gray-700 text-center mb-12 max-w-2xl mx-auto font-medium">Built for modern campus placement workflows — every feature designed with AI intelligence at its core.</p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {features.map(f => (
              <div key={f.title} className="bg-white border-3 border-black shadow-[6px_6px_0_#1a1a1a] p-6 hover:shadow-[8px_8px_0_#1a1a1a] hover:-translate-x-0.5 hover:-translate-y-0.5 transition-all duration-150">
                <div className="text-3xl mb-3">{f.icon}</div>
                <h3 className="font-bold text-black mb-2">{f.title}</h3>
                <p className="text-sm text-gray-600">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Roles */}
      <section className="py-20 px-6">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-black text-black text-center mb-12 uppercase">Built for Every Stakeholder</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {roles.map(r => (
              <div key={r.role} className="bg-white border-3 border-black shadow-[6px_6px_0_#1a1a1a] p-6 hover:shadow-[8px_8px_0_#1a1a1a] hover:-translate-x-0.5 hover:-translate-y-0.5 transition-all duration-150">
                <div className={`w-12 h-12 ${r.color} border-2 border-black shadow-[3px_3px_0_#1a1a1a] flex items-center justify-center text-white font-black text-lg mb-4`}>
                  {r.role[0]}
                </div>
                <h3 className="font-bold text-black mb-2">{r.role}</h3>
                <p className="text-sm text-gray-600">{r.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-6">
        <div className="max-w-4xl mx-auto text-center bg-[#4361ee] border-3 border-black shadow-[8px_8px_0_#1a1a1a] p-12">
          <h2 className="text-3xl font-black text-white mb-4 uppercase">Ready to Transform Placements?</h2>
          <p className="text-blue-100 mb-8 max-w-xl mx-auto font-medium">Join GetMe.ai and experience the future of campus recruitment. AI-powered, data-driven, student-first.</p>
          <Link href="/register" className="inline-block px-8 py-3.5 text-base font-bold text-black bg-[#ffbe0b] border-2 border-black shadow-[4px_4px_0_#1a1a1a] hover:shadow-[5px_5px_0_#1a1a1a] hover:-translate-x-px hover:-translate-y-px active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0_#1a1a1a] transition-all">
            Get Started for Free →
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-6 border-t-3 border-black bg-white">
        <div className="max-w-6xl mx-auto flex items-center justify-between text-sm text-black font-bold">
          <span>© 2026 GetMe.ai — Team CODIGO | Raisoni Tech Hackathon</span>
          <span>PS ID: 1 — AI Driven Placement Hiring Platform</span>
        </div>
      </footer>
    </div>
  );
}
