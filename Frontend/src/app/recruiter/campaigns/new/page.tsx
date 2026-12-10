"use client";
import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { campaignApi, institutionApi } from "@/lib/api";
import { useRouter } from "next/navigation";

export default function NewCampaignPage() {
  const { token, user } = useAuth();
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [institutions, setInstitutions] = useState<any[]>([]);
  const companyName = user?.company_name || "";
  const [form, setForm] = useState({
    role_title: "", jd_text: "", package_lpa: "",
    min_cgpa: "", preferred_branches: "", required_skills: "",
    drive_date: "", max_applications: "100", institution_id: "1", status: "draft"
  });

  useEffect(() => {
    institutionApi.list().then(setInstitutions).catch(() => {});
  }, []);

  const set = (field: string, value: string) => setForm(p => ({ ...p, [field]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    if (!companyName || !form.role_title) { setError("Company name and role title are required"); return; }
    setSaving(true);
    setError("");
    try {
      const data: any = {
        company_name: companyName,
        role_title: form.role_title,
        jd_text: form.jd_text || null,
        package_lpa: form.package_lpa ? parseFloat(form.package_lpa) : null,
        min_cgpa: form.min_cgpa ? parseFloat(form.min_cgpa) : null,
        preferred_branches: form.preferred_branches || null,
        required_skills: form.required_skills || null,
        drive_date: form.drive_date || null,
        max_applications: parseInt(form.max_applications) || 100,
        institution_id: parseInt(form.institution_id) || 1,
        status: form.status,
      };
      const created = await campaignApi.create(token, data);
      router.push(`/recruiter/campaigns/${created.id}`);
    } catch (err: any) {
      setError(err.message || "Failed to create campaign");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-black text-black">Create Campaign</h1>
        <p className="text-gray-600 mt-1">Set up a new hiring campaign</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {error && <div className="p-3 bg-[#f72585]/20 border border-[#f72585] text-red-700 text-sm">{error}</div>}

        <div className="bg-white border-2 border-black p-6 shadow-[6px_6px_0_#1a1a1a] space-y-4">
          <h2 className="text-lg font-black text-black uppercase">Campaign Details</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1.5">Company Name *</label>
              <div className="w-full px-4 py-2.5 border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-[#ffbe0b]/30 text-sm font-bold">{companyName || "No company assigned"}</div>
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1.5">Role Title *</label>
              <input type="text" value={form.role_title} onChange={e => set("role_title", e.target.value)} placeholder="e.g. Software Engineer" className="w-full px-4 py-2.5 border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-white focus:shadow-[5px_5px_0_#4361ee] focus:border-[#4361ee] outline-none text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1.5">Job Description</label>
            <textarea value={form.jd_text} onChange={e => set("jd_text", e.target.value)} rows={4} placeholder="Describe the role, responsibilities, and requirements..." className="w-full px-4 py-2.5 border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-white focus:shadow-[5px_5px_0_#4361ee] focus:border-[#4361ee] outline-none text-sm resize-none" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1.5">Package (LPA)</label>
              <input type="number" step="0.1" value={form.package_lpa} onChange={e => set("package_lpa", e.target.value)} placeholder="8.5" className="w-full px-4 py-2.5 border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-white focus:shadow-[5px_5px_0_#4361ee] focus:border-[#4361ee] outline-none text-sm" />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1.5">Min CGPA</label>
              <input type="number" step="0.1" value={form.min_cgpa} onChange={e => set("min_cgpa", e.target.value)} placeholder="7.0" className="w-full px-4 py-2.5 border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-white focus:shadow-[5px_5px_0_#4361ee] focus:border-[#4361ee] outline-none text-sm" />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1.5">Drive Date</label>
              <input type="date" value={form.drive_date} onChange={e => set("drive_date", e.target.value)} aria-label="Drive date" className="w-full px-4 py-2.5 border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-white focus:shadow-[5px_5px_0_#4361ee] focus:border-[#4361ee] outline-none text-sm" />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1.5">Preferred Branches</label>
              <input type="text" value={form.preferred_branches} onChange={e => set("preferred_branches", e.target.value)} placeholder="CSE, IT, ECE" className="w-full px-4 py-2.5 border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-white focus:shadow-[5px_5px_0_#4361ee] focus:border-[#4361ee] outline-none text-sm" />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1.5">Required Skills</label>
              <input type="text" value={form.required_skills} onChange={e => set("required_skills", e.target.value)} placeholder="Python, SQL, ML" className="w-full px-4 py-2.5 border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-white focus:shadow-[5px_5px_0_#4361ee] focus:border-[#4361ee] outline-none text-sm" />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1.5">Max Applications</label>
              <input type="number" value={form.max_applications} onChange={e => set("max_applications", e.target.value)} aria-label="Max applications" className="w-full px-4 py-2.5 border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-white focus:shadow-[5px_5px_0_#4361ee] focus:border-[#4361ee] outline-none text-sm" />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1.5">Institution</label>
              <select value={form.institution_id} onChange={e => set("institution_id", e.target.value)} aria-label="Institution" className="w-full px-4 py-2.5 border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-white focus:shadow-[5px_5px_0_#4361ee] focus:border-[#4361ee] outline-none text-sm">
                {institutions.map((inst: any) => <option key={inst.id} value={inst.id}>{inst.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1.5">Status</label>
              <select value={form.status} onChange={e => set("status", e.target.value)} aria-label="Campaign status" className="w-full px-4 py-2.5 border-2 border-black shadow-[3px_3px_0_#1a1a1a] bg-white focus:shadow-[5px_5px_0_#4361ee] focus:border-[#4361ee] outline-none text-sm">
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="active">Active</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <button type="button" onClick={() => router.back()} className="flex-1 py-2.5 text-sm font-bold text-gray-700 bg-white border-2 border-black shadow-[3px_3px_0_#1a1a1a] hover:bg-white transition-all">Cancel</button>
          <button type="submit" disabled={saving} className="flex-1 py-2.5 text-sm font-bold text-white bg-[#4361ee] shadow-[4px_4px_0_#1a1a1a] transition-all disabled:opacity-50">
            {saving ? "Creating..." : "Create Campaign"}
          </button>
        </div>
      </form>
    </div>
  );
}
