"use client";
import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { DashboardLayout } from "@/components/sidebar";
import { recruiterApi, campaignApi } from "@/lib/api";

export default function JDBuilderPage() {
  const { token, user } = useAuth();
  const companyName = user?.company_name || "";
  const [form, setForm] = useState({ role_title: "", skills: "", package: "", extra_notes: "" });
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleGenerate = async () => {
    if (!form.role_title || !companyName) return;
    setLoading(true);
    setResult(null);
    setSaved(false);
    try {
      const data = await recruiterApi.generateJd(token!, { ...form, company_name: companyName });
      setResult(data);
    } catch (err: any) {
      alert(err.message || "Failed to generate JD");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveAsCampaign = async () => {
    if (!result) return;
    setSaving(true);
    try {
      await campaignApi.create(token!, {
        company_name: companyName,
        role_title: form.role_title,
        jd_text: result.full_jd || "",
        package_lpa: parseFloat(form.package) || 0,
        required_skills: form.skills,
        status: "draft",
      });
      setSaved(true);
    } catch (err: any) {
      alert(err.message || "Failed to save campaign");
    } finally {
      setSaving(false);
    }
  };

  const inputCls = "w-full px-4 py-3 border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-white text-sm font-bold text-black focus:outline-none focus:shadow-[1px_1px_0_#1a1a1a] focus:translate-x-[2px] focus:translate-y-[2px] transition-all";

  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-[#7209b7] border-3 border-black p-6 shadow-[6px_6px_0_#1a1a1a]">
          <h1 className="text-2xl font-black text-white">🤖 AI Job Description Builder</h1>
          <p className="text-sm text-white/80 mt-1">Generate professional JDs powered by AI — just enter the basics</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Input Section */}
          <div className="bg-white border-3 border-black p-6 shadow-[6px_6px_0_#1a1a1a] space-y-4">
            <h2 className="text-lg font-black text-black border-b-2 border-black pb-2">Role Details</h2>
            <div>
              <label className="block text-xs font-black text-gray-700 mb-1 uppercase">Company</label>
              <div className="w-full px-4 py-3 border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-[#ffbe0b]/30 text-sm font-black text-black">{companyName || "No company assigned"}</div>
            </div>
            <div>
              <label className="block text-xs font-black text-gray-700 mb-1 uppercase">Role Title *</label>
              <input value={form.role_title} onChange={e => setForm(p => ({ ...p, role_title: e.target.value }))} placeholder="e.g. Software Developer" className={inputCls} />
            </div>
            <div>
              <label className="block text-xs font-black text-gray-700 mb-1 uppercase">Key Skills</label>
              <input value={form.skills} onChange={e => setForm(p => ({ ...p, skills: e.target.value }))} placeholder="e.g. Python, React, AWS" className={inputCls} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-black text-gray-700 mb-1 uppercase">Package (LPA)</label>
                <input value={form.package} onChange={e => setForm(p => ({ ...p, package: e.target.value }))} placeholder="e.g. 8" className={inputCls} />
              </div>
              <div>
                <label className="block text-xs font-black text-gray-700 mb-1 uppercase">Extra Notes</label>
                <input value={form.extra_notes} onChange={e => setForm(p => ({ ...p, extra_notes: e.target.value }))} placeholder="e.g. Remote work, Pune office" className={inputCls} />
              </div>
            </div>
            <button onClick={handleGenerate} disabled={loading || !form.role_title || !companyName} className="w-full py-3 text-sm font-black text-white bg-[#4361ee] border-2 border-black shadow-[4px_4px_0_#1a1a1a] hover:shadow-[2px_2px_0_#1a1a1a] hover:translate-x-0.5 hover:translate-y-0.5 transition-all disabled:opacity-50">
              {loading ? "⏳ Generating with AI..." : "✨ Generate JD with AI"}
            </button>
          </div>

          {/* Preview Section */}
          <div className="bg-white border-3 border-black p-6 shadow-[6px_6px_0_#1a1a1a] space-y-4">
            <div className="flex items-center justify-between border-b-2 border-black pb-2">
              <h2 className="text-lg font-black text-black">Generated JD Preview</h2>
              {result && (
                <button onClick={handleSaveAsCampaign} disabled={saving || saved} className="px-4 py-2 text-xs font-black text-white bg-[#06d6a0] border-2 border-black shadow-[3px_3px_0_#1a1a1a] hover:shadow-[1px_1px_0_#1a1a1a] hover:translate-x-0.5 hover:translate-y-0.5 transition-all disabled:opacity-50">
                  {saved ? "✅ Saved!" : saving ? "Saving..." : "💾 Save as Campaign"}
                </button>
              )}
            </div>

            {!result ? (
              <div className="flex flex-col items-center justify-center h-64 text-center">
                <div className="text-5xl mb-3">📝</div>
                <p className="text-sm font-bold text-gray-500">Fill in the details and generate a JD</p>
                <p className="text-xs text-gray-400 mt-1">AI will create a structured job description</p>
              </div>
            ) : (
              <div className="space-y-4 max-h-130 overflow-y-auto pr-2">
                {result.summary && (
                  <div>
                    <h3 className="text-sm font-black text-[#4361ee] uppercase mb-1">Summary</h3>
                    <p className="text-sm text-gray-700">{result.summary}</p>
                  </div>
                )}
                {result.responsibilities?.length > 0 && (
                  <div>
                    <h3 className="text-sm font-black text-[#4361ee] uppercase mb-1">Responsibilities</h3>
                    <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
                      {result.responsibilities.map((r: string, i: number) => <li key={i}>{r}</li>)}
                    </ul>
                  </div>
                )}
                {result.requirements?.length > 0 && (
                  <div>
                    <h3 className="text-sm font-black text-[#f72585] uppercase mb-1">Requirements</h3>
                    <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
                      {result.requirements.map((r: string, i: number) => <li key={i}>{r}</li>)}
                    </ul>
                  </div>
                )}
                {result.preferred?.length > 0 && (
                  <div>
                    <h3 className="text-sm font-black text-[#ffbe0b] uppercase mb-1">Preferred Qualifications</h3>
                    <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
                      {result.preferred.map((r: string, i: number) => <li key={i}>{r}</li>)}
                    </ul>
                  </div>
                )}
                {result.benefits?.length > 0 && (
                  <div>
                    <h3 className="text-sm font-black text-[#06d6a0] uppercase mb-1">Benefits</h3>
                    <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
                      {result.benefits.map((r: string, i: number) => <li key={i}>{r}</li>)}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
