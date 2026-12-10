"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { ReactNode, useState } from "react";

interface NavItem {
  label: string;
  href: string;
  icon: ReactNode;
}

const studentNav: NavItem[] = [
  { label: "Dashboard", href: "/student", icon: <HomeIcon /> },
  { label: "My Profile", href: "/student/profile", icon: <UserIcon /> },
  { label: "Drives", href: "/student/drives", icon: <BriefcaseIcon /> },
  { label: "Assessments", href: "/student/assessments", icon: <ClipboardIcon /> },
  { label: "Interviews", href: "/student/interviews", icon: <CalendarIcon /> },
  { label: "Resume Analysis", href: "/student/resume-analysis", icon: <DocumentIcon /> },
  { label: "AI Insights", href: "/student/recommendations", icon: <SparklesIcon /> },
];

const recruiterNav: NavItem[] = [
  { label: "Dashboard", href: "/recruiter", icon: <HomeIcon /> },
  { label: "Campaigns", href: "/recruiter/campaigns", icon: <BriefcaseIcon /> },
  { label: "Create Campaign", href: "/recruiter/campaigns/new", icon: <PlusIcon /> },
  { label: "JD Builder", href: "/recruiter/jd-builder", icon: <DocumentIcon /> },
  { label: "AI Scoring", href: "/recruiter/candidates", icon: <SparklesIcon /> },
  { label: "Feedback", href: "/recruiter/feedback", icon: <ClipboardIcon /> },
  { label: "Analytics", href: "/recruiter/analytics", icon: <ChartIcon /> },
  { label: "Shortlist", href: "/recruiter/shortlist", icon: <ShieldIcon /> },
];

const tpoNav: NavItem[] = [
  { label: "Dashboard", href: "/tpo", icon: <HomeIcon /> },
  { label: "Analytics", href: "/tpo/analytics", icon: <ChartIcon /> },
  { label: "Campaigns", href: "/tpo/campaigns", icon: <BriefcaseIcon /> },
];

const adminNav: NavItem[] = [
  { label: "Dashboard", href: "/admin", icon: <HomeIcon /> },
  { label: "Users", href: "/admin/users", icon: <UsersIcon /> },
  { label: "Colleges & Companies", href: "/admin/manage", icon: <BuildingIcon /> },
  { label: "Audit Logs", href: "/admin/audit", icon: <ShieldIcon /> },
];

export function Sidebar() {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  if (!user) return null;

  const navMap: Record<string, NavItem[]> = {
    student: studentNav,
    recruiter: recruiterNav,
    tpo: tpoNav,
    admin: adminNav,
  };
  const items = navMap[user.role] || studentNav;

  return (
    <aside className={`fixed left-0 top-0 h-screen bg-white border-r-3 border-black shadow-[6px_0_0_#1a1a1a] z-40 transition-all duration-300 ${collapsed ? "w-16" : "w-64"}`}>
      <div className="flex flex-col h-full">
        {/* Logo */}
        <div className="flex items-center justify-between p-4 border-b-3 border-black bg-[#ffbe0b]">
          {!collapsed && (
            <Link href="/" className="flex items-center gap-2">
              <div className="w-8 h-8 bg-[#4361ee] border-2 border-black shadow-[2px_2px_0_#1a1a1a] flex items-center justify-center">
                <span className="text-white font-black text-sm">G</span>
              </div>
              <span className="text-lg font-black text-black">GetMe.ai</span>
            </Link>
          )}
          <button onClick={() => setCollapsed(c => !c)} className="p-1.5 border-2 border-black bg-white shadow-[2px_2px_0_#1a1a1a] hover:shadow-[1px_1px_0_#1a1a1a] hover:translate-x-px hover:translate-y-px transition-all text-black">
            {collapsed ? <ChevronRightIcon /> : <ChevronLeftIcon />}
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto">
          {items.map(item => {
            const active = pathname === item.href || (item.href !== `/${user.role}` && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 text-sm font-bold transition-all duration-100 border-2 ${
                  active
                    ? "bg-[#4361ee] text-white border-black shadow-[3px_3px_0_#1a1a1a]"
                    : "border-transparent text-black hover:bg-[#ffbe0b] hover:border-black hover:shadow-[3px_3px_0_#1a1a1a]"
                }`}
                title={collapsed ? item.label : undefined}
              >
                <span className="w-5 h-5 shrink-0">{item.icon}</span>
                {!collapsed && <span>{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        {/* User / Logout */}
        <div className="p-3 border-t-3 border-black">
          {!collapsed && (
            <div className="flex items-center gap-3 px-3 py-2 mb-2">
              <div className="w-8 h-8 bg-[#f72585] border-2 border-black shadow-[2px_2px_0_#1a1a1a] flex items-center justify-center text-white text-xs font-black">
                {user.full_name.charAt(0)}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-black truncate">{user.full_name}</p>
                <p className="text-xs font-bold text-gray-500 uppercase">{user.role}</p>
              </div>
            </div>
          )}
          <button
            onClick={logout}
            className="flex items-center gap-3 w-full px-3 py-2.5 text-sm font-bold text-[#f72585] border-2 border-transparent hover:border-black hover:bg-[#f72585] hover:text-white hover:shadow-[3px_3px_0_#1a1a1a] transition-all"
            title="Logout"
          >
            <LogoutIcon />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </div>
    </aside>
  );
}

export function DashboardLayout({ children }: { children: ReactNode }) {
  const [sidebarCollapsed] = useState(false);
  return (
    <div className="min-h-screen bg-[#f0e6d3]">
      <Sidebar />
      <main className={`transition-all duration-300 ${sidebarCollapsed ? "ml-16" : "ml-64"} p-6`}>
        {children}
      </main>
    </div>
  );
}

// ── Minimal SVG Icons ──
function HomeIcon() { return <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>; }
function UserIcon() { return <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>; }
function BriefcaseIcon() { return <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>; }
function ClipboardIcon() { return <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>; }
function CalendarIcon() { return <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>; }
function SparklesIcon() { return <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" /></svg>; }
function DocumentIcon() { return <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>; }
function ChartIcon() { return <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>; }
function UsersIcon() { return <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>; }
function ShieldIcon() { return <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>; }
function PlusIcon() { return <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v16m8-8H4" /></svg>; }
function LogoutIcon() { return <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>; }
function ChevronLeftIcon() { return <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>; }
function ChevronRightIcon() { return <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>; }
function BuildingIcon() { return <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>; }
