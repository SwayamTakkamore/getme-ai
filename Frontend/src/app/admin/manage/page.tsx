"use client";
import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { institutionApi, companyApi, adminApi } from "@/lib/api";

interface Institution {
  id: number;
  name: string;
  city: string | null;
  state: string | null;
  inst_type: string | null;
}

interface Company {
  id: number;
  name: string;
  website: string;
  industry: string;
  description: string;
  logo_url: string;
  created_at: string | null;
}

export default function AdminManagePage() {
  const { token } = useAuth();
  const [tab, setTab] = useState<"colleges" | "companies">("colleges");

  // ── Colleges state ──
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [instForm, setInstForm] = useState({ name: "", city: "", state: "", inst_type: "engineering" });
  const [editingInst, setEditingInst] = useState<Institution | null>(null);
  const [instLoading, setInstLoading] = useState(false);

  // ── Companies state ──
  const [companies, setCompanies] = useState<Company[]>([]);
  const [compForm, setCompForm] = useState({ name: "", website: "", industry: "", description: "" });
  const [editingComp, setEditingComp] = useState<Company | null>(null);
  const [compLoading, setCompLoading] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    loadInstitutions();
    loadCompanies();
  }, []);

  const loadInstitutions = async () => {
    try {
      const data = await institutionApi.list();
      setInstitutions(data);
    } catch {}
  };

  const loadCompanies = async () => {
    try {
      const data = await companyApi.list();
      setCompanies(data);
    } catch {}
  };

  const flash = (msg: string) => {
    setSuccess(msg);
    setError("");
    setTimeout(() => setSuccess(""), 3000);
  };

  // ── Institution handlers ──
  const handleInstSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !instForm.name.trim()) return;
    setInstLoading(true);
    setError("");
    try {
      if (editingInst) {
        await adminApi.updateInstitution(token, editingInst.id, instForm);
        flash(`Updated "${instForm.name}"`);
      } else {
        await adminApi.createInstitution(token, instForm);
        flash(`Added "${instForm.name}"`);
      }
      setInstForm({ name: "", city: "", state: "", inst_type: "engineering" });
      setEditingInst(null);
      await loadInstitutions();
    } catch (err: any) {
      setError(err.message || "Failed");
    } finally {
      setInstLoading(false);
    }
  };

  const handleInstEdit = (inst: Institution) => {
    setEditingInst(inst);
    setInstForm({ name: inst.name, city: inst.city || "", state: inst.state || "", inst_type: inst.inst_type || "engineering" });
  };

  const handleInstDelete = async (inst: Institution) => {
    if (!token || !confirm(`Delete "${inst.name}"? This cannot be undone.`)) return;
    try {
      await adminApi.deleteInstitution(token, inst.id);
      flash(`Deleted "${inst.name}"`);
      await loadInstitutions();
    } catch (err: any) {
      setError(err.message || "Failed to delete");
    }
  };

  // ── Company handlers ──
  const handleCompSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !compForm.name.trim()) return;
    setCompLoading(true);
    setError("");
    try {
      if (editingComp) {
        await adminApi.updateCompany(token, editingComp.id, compForm);
        flash(`Updated "${compForm.name}"`);
      } else {
        await adminApi.createCompany(token, compForm);
        flash(`Added "${compForm.name}"`);
      }
      setCompForm({ name: "", website: "", industry: "", description: "" });
      setEditingComp(null);
      await loadCompanies();
    } catch (err: any) {
      setError(err.message || "Failed");
    } finally {
      setCompLoading(false);
    }
  };

  const handleCompEdit = (comp: Company) => {
    setEditingComp(comp);
    setCompForm({ name: comp.name, website: comp.website || "", industry: comp.industry || "", description: comp.description || "" });
  };

  const handleCompDelete = async (comp: Company) => {
    if (!token || !confirm(`Delete "${comp.name}"? This cannot be undone.`)) return;
    try {
      await adminApi.deleteCompany(token, comp.id);
      flash(`Deleted "${comp.name}"`);
      await loadCompanies();
    } catch (err: any) {
      setError(err.message || "Failed to delete");
    }
  };

  const inputCls = "w-full px-3 py-2 border-2 border-black bg-white shadow-[3px_3px_0_#1a1a1a] focus:shadow-[5px_5px_0_#4361ee] focus:border-[#4361ee] outline-none transition-all text-sm";
  const btnPrimary = "px-4 py-2 text-sm font-bold text-white bg-[#4361ee] border-2 border-black shadow-[3px_3px_0_#1a1a1a] hover:shadow-[4px_4px_0_#1a1a1a] hover:-translate-x-[1px] hover:-translate-y-[1px] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_#1a1a1a] transition-all disabled:opacity-50";
  const btnDanger = "px-3 py-1.5 text-xs font-bold text-white bg-[#f72585] border-2 border-black shadow-[2px_2px_0_#1a1a1a] hover:shadow-[3px_3px_0_#1a1a1a] transition-all";
  const btnSecondary = "px-3 py-1.5 text-xs font-bold text-black bg-[#ffbe0b] border-2 border-black shadow-[2px_2px_0_#1a1a1a] hover:shadow-[3px_3px_0_#1a1a1a] transition-all";

  return (
    <div className="max-w-5xl mx-auto">
      <h1 className="text-3xl font-black text-black uppercase mb-2">Manage Colleges & Companies</h1>
      <p className="text-gray-600 font-medium mb-6">Add, edit, or remove colleges and companies. Changes reflect across the platform instantly.</p>

      {error && <div className="p-3 mb-4 bg-[#f72585] border-2 border-black shadow-[3px_3px_0_#1a1a1a] text-white text-sm font-bold">{error}</div>}
      {success && <div className="p-3 mb-4 bg-[#06d6a0] border-2 border-black shadow-[3px_3px_0_#1a1a1a] text-black text-sm font-bold">{success}</div>}

      {/* Tab Switcher */}
      <div className="flex gap-2 mb-6">
        {(["colleges", "companies"] as const).map(t => (
          <button
            key={t}
            onClick={() => { setTab(t); setError(""); setSuccess(""); }}
            className={`px-5 py-2.5 text-sm font-bold border-2 border-black transition-all capitalize ${
              tab === t
                ? "bg-[#4361ee] text-white shadow-[4px_4px_0_#1a1a1a]"
                : "bg-white text-black shadow-[3px_3px_0_#1a1a1a] hover:bg-[#ffbe0b]"
            }`}
          >
            {t === "colleges" ? `🏫 Colleges (${institutions.length})` : `🏢 Companies (${companies.length})`}
          </button>
        ))}
      </div>

      {/* ═══════ COLLEGES TAB ═══════ */}
      {tab === "colleges" && (
        <div className="space-y-6">
          {/* Add/Edit Form */}
          <div className="bg-white border-3 border-black shadow-[6px_6px_0_#1a1a1a] p-6">
            <h2 className="text-lg font-black text-black uppercase mb-4">
              {editingInst ? `✏️ Edit "${editingInst.name}"` : "➕ Add New College"}
            </h2>
            <form onSubmit={handleInstSubmit} className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-black mb-1 uppercase tracking-wide">Name *</label>
                  <input type="text" value={instForm.name} onChange={e => setInstForm(p => ({ ...p, name: e.target.value }))} placeholder="e.g. GH Raisoni College of Engineering" className={inputCls} required />
                </div>
                <div>
                  <label className="block text-xs font-bold text-black mb-1 uppercase tracking-wide">City</label>
                  <input type="text" value={instForm.city} onChange={e => setInstForm(p => ({ ...p, city: e.target.value }))} placeholder="e.g. Nagpur" className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-black mb-1 uppercase tracking-wide">State</label>
                  <input type="text" value={instForm.state} onChange={e => setInstForm(p => ({ ...p, state: e.target.value }))} placeholder="e.g. Maharashtra" className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-black mb-1 uppercase tracking-wide">Type</label>
                  <select value={instForm.inst_type} onChange={e => setInstForm(p => ({ ...p, inst_type: e.target.value }))} className={inputCls}>
                    <option value="engineering">Engineering</option>
                    <option value="management">Management</option>
                    <option value="pharmacy">Pharmacy</option>
                    <option value="arts">Arts & Science</option>
                    <option value="medical">Medical</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                <button type="submit" disabled={instLoading} className={btnPrimary}>
                  {instLoading ? "Saving..." : editingInst ? "Update College" : "Add College"}
                </button>
                {editingInst && (
                  <button type="button" onClick={() => { setEditingInst(null); setInstForm({ name: "", city: "", state: "", inst_type: "engineering" }); }} className={btnSecondary}>
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* List */}
          <div className="bg-white border-3 border-black shadow-[6px_6px_0_#1a1a1a]">
            <div className="p-4 border-b-3 border-black bg-[#ffbe0b]">
              <h2 className="text-lg font-black text-black uppercase">All Colleges ({institutions.length})</h2>
            </div>
            {institutions.length === 0 ? (
              <div className="p-8 text-center text-gray-500 font-medium">No colleges added yet. Add one above!</div>
            ) : (
              <div className="divide-y-2 divide-black">
                {institutions.map(inst => (
                  <div key={inst.id} className="p-4 flex items-center justify-between hover:bg-[#f0e6d3] transition-colors">
                    <div>
                      <p className="font-bold text-black text-sm">{inst.name}</p>
                      <p className="text-xs text-gray-600">
                        {[inst.city, inst.state].filter(Boolean).join(", ")}
                        {inst.inst_type && <span className="ml-2 px-2 py-0.5 bg-[#4361ee] text-white text-[10px] font-bold border border-black uppercase">{inst.inst_type}</span>}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => handleInstEdit(inst)} className={btnSecondary}>Edit</button>
                      <button onClick={() => handleInstDelete(inst)} className={btnDanger}>Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ═══════ COMPANIES TAB ═══════ */}
      {tab === "companies" && (
        <div className="space-y-6">
          {/* Add/Edit Form */}
          <div className="bg-white border-3 border-black shadow-[6px_6px_0_#1a1a1a] p-6">
            <h2 className="text-lg font-black text-black uppercase mb-4">
              {editingComp ? `✏️ Edit "${editingComp.name}"` : "➕ Add New Company"}
            </h2>
            <form onSubmit={handleCompSubmit} className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-black mb-1 uppercase tracking-wide">Company Name *</label>
                  <input type="text" value={compForm.name} onChange={e => setCompForm(p => ({ ...p, name: e.target.value }))} placeholder="e.g. Infosys" className={inputCls} required />
                </div>
                <div>
                  <label className="block text-xs font-bold text-black mb-1 uppercase tracking-wide">Website</label>
                  <input type="text" value={compForm.website} onChange={e => setCompForm(p => ({ ...p, website: e.target.value }))} placeholder="e.g. https://infosys.com" className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-black mb-1 uppercase tracking-wide">Industry</label>
                  <input type="text" value={compForm.industry} onChange={e => setCompForm(p => ({ ...p, industry: e.target.value }))} placeholder="e.g. IT Services" className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-black mb-1 uppercase tracking-wide">Description</label>
                  <input type="text" value={compForm.description} onChange={e => setCompForm(p => ({ ...p, description: e.target.value }))} placeholder="Brief about the company" className={inputCls} />
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                <button type="submit" disabled={compLoading} className={btnPrimary}>
                  {compLoading ? "Saving..." : editingComp ? "Update Company" : "Add Company"}
                </button>
                {editingComp && (
                  <button type="button" onClick={() => { setEditingComp(null); setCompForm({ name: "", website: "", industry: "", description: "" }); }} className={btnSecondary}>
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* List */}
          <div className="bg-white border-3 border-black shadow-[6px_6px_0_#1a1a1a]">
            <div className="p-4 border-b-3 border-black bg-[#7209b7]">
              <h2 className="text-lg font-black text-white uppercase">All Companies ({companies.length})</h2>
            </div>
            {companies.length === 0 ? (
              <div className="p-8 text-center text-gray-500 font-medium">No companies added yet. Add one above!</div>
            ) : (
              <div className="divide-y-2 divide-black">
                {companies.map(comp => (
                  <div key={comp.id} className="p-4 flex items-center justify-between hover:bg-[#f0e6d3] transition-colors">
                    <div>
                      <p className="font-bold text-black text-sm">{comp.name}</p>
                      <p className="text-xs text-gray-600">
                        {comp.industry && <span className="mr-2 px-2 py-0.5 bg-[#7209b7] text-white text-[10px] font-bold border border-black">{comp.industry}</span>}
                        {comp.website && <a href={comp.website} target="_blank" rel="noopener noreferrer" className="text-[#4361ee] hover:underline">{comp.website}</a>}
                      </p>
                      {comp.description && <p className="text-xs text-gray-500 mt-0.5">{comp.description}</p>}
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => handleCompEdit(comp)} className={btnSecondary}>Edit</button>
                      <button onClick={() => handleCompDelete(comp)} className={btnDanger}>Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
