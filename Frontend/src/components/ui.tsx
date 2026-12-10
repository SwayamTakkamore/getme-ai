"use client";
import { ButtonHTMLAttributes, InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes, ReactNode } from "react";

// ── Button ──
interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "danger" | "ghost";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
}
export function Button({ variant = "primary", size = "md", loading, children, className = "", disabled, ...rest }: BtnProps) {
  const base = "inline-flex items-center justify-center font-bold border-2 border-black transition-all duration-100 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none";
  const variants: Record<string, string> = {
    primary: "bg-[#4361ee] text-white shadow-[4px_4px_0_#1a1a1a] hover:shadow-[5px_5px_0_#1a1a1a] hover:-translate-x-[1px] hover:-translate-y-[1px] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_#1a1a1a]",
    secondary: "bg-white text-black shadow-[4px_4px_0_#1a1a1a] hover:shadow-[5px_5px_0_#1a1a1a] hover:-translate-x-[1px] hover:-translate-y-[1px] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_#1a1a1a]",
    danger: "bg-[#f72585] text-white shadow-[4px_4px_0_#1a1a1a] hover:shadow-[5px_5px_0_#1a1a1a] hover:-translate-x-[1px] hover:-translate-y-[1px] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_#1a1a1a]",
    ghost: "bg-transparent text-black border-transparent shadow-none hover:bg-[#ffbe0b] hover:border-black hover:shadow-[3px_3px_0_#1a1a1a]",
  };
  const sizes: Record<string, string> = {
    sm: "px-3 py-1.5 text-sm gap-1.5",
    md: "px-5 py-2.5 text-sm gap-2",
    lg: "px-7 py-3.5 text-base gap-2",
  };
  return (
    <button className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} disabled={disabled || loading} {...rest}>
      {loading && <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />}
      {children}
    </button>
  );
}

// ── Input ──
interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}
export function Input({ label, error, className = "", ...rest }: InputProps) {
  return (
    <div className="space-y-1.5">
      {label && <label className="block text-sm font-bold text-black uppercase tracking-wide">{label}</label>}
      <input
        className={`w-full px-4 py-2.5 bg-white border-2 border-black shadow-[3px_3px_0_#1a1a1a] text-black placeholder-gray-400 focus:shadow-[5px_5px_0_#4361ee] focus:border-[#4361ee] outline-none transition-all ${error ? "border-[#f72585] shadow-[3px_3px_0_#f72585]" : ""} ${className}`}
        {...rest}
      />
      {error && <p className="text-sm font-bold text-[#f72585]">{error}</p>}
    </div>
  );
}

// ── Textarea ──
interface TAProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}
export function Textarea({ label, error, className = "", ...rest }: TAProps) {
  return (
    <div className="space-y-1.5">
      {label && <label className="block text-sm font-bold text-black uppercase tracking-wide">{label}</label>}
      <textarea
        className={`w-full px-4 py-2.5 bg-white border-2 border-black shadow-[3px_3px_0_#1a1a1a] text-black placeholder-gray-400 focus:shadow-[5px_5px_0_#4361ee] focus:border-[#4361ee] outline-none transition-all resize-y min-h-20 ${error ? "border-[#f72585] shadow-[3px_3px_0_#f72585]" : ""} ${className}`}
        {...rest}
      />
      {error && <p className="text-sm font-bold text-[#f72585]">{error}</p>}
    </div>
  );
}

// ── Select ──
interface SelProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: { value: string; label: string }[];
}
export function Select({ label, error, options, className = "", ...rest }: SelProps) {
  return (
    <div className="space-y-1.5">
      {label && <label className="block text-sm font-bold text-black uppercase tracking-wide">{label}</label>}
      <select
        className={`w-full px-4 py-2.5 bg-white border-2 border-black shadow-[3px_3px_0_#1a1a1a] text-black focus:shadow-[5px_5px_0_#4361ee] focus:border-[#4361ee] outline-none transition-all ${className}`}
        {...rest}
      >
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      {error && <p className="text-sm font-bold text-[#f72585]">{error}</p>}
    </div>
  );
}

// ── Card ──
export function Card({ children, className = "", hover = false }: { children: ReactNode; className?: string; hover?: boolean }) {
  return (
    <div className={`bg-white border-3 border-black shadow-[6px_6px_0_#1a1a1a] ${hover ? "hover:shadow-[8px_8px_0_#1a1a1a] hover:-translate-x-0.5 hover:-translate-y-0.5 transition-all duration-150" : ""} ${className}`}>
      {children}
    </div>
  );
}

// ── Badge ──
export function Badge({ children, color = "blue", className = "" }: { children: ReactNode; color?: string; className?: string }) {
  const colors: Record<string, string> = {
    blue: "bg-[#4361ee] text-white",
    green: "bg-[#06d6a0] text-black",
    red: "bg-[#f72585] text-white",
    yellow: "bg-[#ffbe0b] text-black",
    purple: "bg-[#7209b7] text-white",
    gray: "bg-gray-200 text-black",
  };
  return (
    <span className={`inline-flex items-center px-3 py-1 border-2 border-black text-xs font-bold uppercase tracking-wide shadow-[2px_2px_0_#1a1a1a] ${colors[color] || colors.blue} ${className}`}>
      {children}
    </span>
  );
}

// ── Modal ──
export function Modal({ open, onClose, title, children, size = "md" }: {
  open: boolean; onClose: () => void; title: string; children: ReactNode; size?: "sm" | "md" | "lg";
}) {
  if (!open) return null;
  const sizes: Record<string, string> = { sm: "max-w-md", md: "max-w-2xl", lg: "max-w-4xl" };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className={`relative bg-white border-3 border-black shadow-[8px_8px_0_#1a1a1a] w-full ${sizes[size]} max-h-[90vh] overflow-auto`}>
        <div className="flex items-center justify-between p-5 border-b-3 border-black bg-[#ffbe0b]">
          <h2 className="text-lg font-black text-black uppercase">{title}</h2>
          <button onClick={onClose} aria-label="Close modal" className="w-8 h-8 bg-[#f72585] text-white border-2 border-black shadow-[2px_2px_0_#1a1a1a] flex items-center justify-center font-bold hover:translate-x-px hover:translate-y-px hover:shadow-[1px_1px_0_#1a1a1a] transition-all">
            ✕
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

// ── Stat Card ──
export function StatCard({ label, value, icon, trend }: { label: string; value: string | number; icon?: ReactNode; trend?: string }) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">{label}</p>
          <p className="text-3xl font-black text-black mt-1">{value}</p>
          {trend && <p className="text-xs font-bold text-[#06d6a0] mt-1 uppercase">{trend}</p>}
        </div>
        {icon && <div className="w-14 h-14 bg-[#ffbe0b] border-2 border-black shadow-[3px_3px_0_#1a1a1a] flex items-center justify-center text-xl">{icon}</div>}
      </div>
    </Card>
  );
}

// ── Loading Spinner ──
export function Spinner({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const s: Record<string, string> = { sm: "w-4 h-4", md: "w-8 h-8", lg: "w-12 h-12" };
  return (
    <div className="flex items-center justify-center p-8">
      <div className={`${s[size]} border-4 border-black border-t-[#4361ee] rounded-full animate-spin`} />
    </div>
  );
}

// ── Empty State ──
export function EmptyState({ title, message, action }: { title: string; message: string; action?: ReactNode }) {
  return (
    <div className="text-center py-12 px-4">
      <div className="w-20 h-20 bg-[#ffbe0b] border-3 border-black shadow-[4px_4px_0_#1a1a1a] flex items-center justify-center mx-auto mb-4">
        <svg className="w-10 h-10 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" /></svg>
      </div>
      <h3 className="text-xl font-black text-black uppercase">{title}</h3>
      <p className="text-gray-600 font-medium mt-1">{message}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

// ── Toast (simple) – used via toast state ──
export function Toast({ message, type = "success", onClose }: { message: string; type?: "success" | "error" | "info"; onClose: () => void }) {
  const colors: Record<string, string> = {
    success: "bg-[#06d6a0] text-black",
    error: "bg-[#f72585] text-white",
    info: "bg-[#4361ee] text-white",
  };
  return (
    <div className={`fixed top-4 right-4 z-100 px-5 py-3 border-3 border-black shadow-[4px_4px_0_#1a1a1a] ${colors[type]} animate-slide-in`}>
      <div className="flex items-center gap-3">
        <span className="text-sm font-bold">{message}</span>
        <button onClick={onClose} className="ml-2 font-black hover:scale-110 transition-transform">✕</button>
      </div>
    </div>
  );
}
