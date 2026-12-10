"use client";
import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { studentApi } from "@/lib/api";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Cell,
} from "recharts";

const COLORS = ["#4361ee", "#f72585", "#06d6a0", "#ffbe0b", "#7209b7", "#fb5607"];

export default function StudentRecommendationsPage() {
  const { token } = useAuth();
  const [recommendations, setRecommendations] = useState<any>(null);
  const [prediction, setPrediction] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showFormula, setShowFormula] = useState(false);

  useEffect(() => {
    if (!token) return;
    Promise.all([
      studentApi.recommendations(token).catch(() => null),
      studentApi.prediction(token).catch(() => null),
    ]).then(([r, p]) => {
      setRecommendations(r);
      setPrediction(p);
      setLoading(false);
    });
  }, [token]);

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin w-8 h-8 border-4 border-black border-t-[#4361ee]" /></div>;

  const roleChartData = (recommendations?.recommended_roles || []).map((r: any) => ({
    name: (typeof r === "string" ? r : r.role || "Role").substring(0, 18),
    score: typeof r === "string" ? 50 : (r.score ?? 0),
  }));

  const factorBreakdown = prediction?.factor_breakdown || [];
  const factorChartData = factorBreakdown.map((f: any) => ({
    factor: f.factor?.substring(0, 14) || "Factor",
    contribution: f.contribution || 0,
    normalized: f.normalized || 0,
    fullMark: 100,
  }));

  const scoreComponents = prediction?.score_components || {};

  const contributionData = factorBreakdown.map((f: any) => ({
    name: f.factor?.substring(0, 12) || "",
    contribution: f.contribution || 0,
    weight: Math.round((f.weight || 0) * 100),
  }));

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-2xl font-black text-black uppercase">🤖 AI Recommendations</h1>
        <p className="text-gray-600 mt-1 font-medium">Explainable AI-powered role suggestions and placement prediction</p>
      </div>

      {prediction && (
        <>
          {/* Hero Stats */}
          <div className="bg-[#4361ee] border-3 border-black p-8 shadow-[6px_6px_0_#1a1a1a] text-white">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-black uppercase">🔮 Placement Prediction</h2>
              <button onClick={() => setShowFormula(!showFormula)} className="px-4 py-1.5 text-xs font-bold bg-white/20 border-2 border-white/40 hover:bg-white/30 transition-all">
                {showFormula ? "Hide Formula" : "📐 Show Formula"}
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center">
                <div className="text-6xl font-black mb-2">{Math.round(prediction.placement_probability)}%</div>
                <div className="text-blue-200 text-sm font-bold uppercase tracking-wide">Placement Probability</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-black mb-2 capitalize">{prediction.confidence}</div>
                <div className="text-blue-200 text-sm font-bold uppercase tracking-wide">Confidence Level</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-black mb-2">{prediction.predicted_package_range || "N/A"}</div>
                <div className="text-blue-200 text-sm font-bold uppercase tracking-wide">Predicted Package</div>
              </div>
            </div>

            {prediction.confidence_reasoning && (
              <div className="mt-4 p-3 bg-white/10 border-2 border-white/30">
                <span className="text-xs font-bold text-blue-200 uppercase">Why this confidence? </span>
                <span className="text-sm font-medium text-white">{prediction.confidence_reasoning}</span>
              </div>
            )}

            {showFormula && (
              <div className="mt-4 p-4 bg-black/30 border-2 border-white/30 font-mono">
                <div className="text-sm text-blue-200 font-bold mb-2">Scoring Formula:</div>
                <div className="text-white text-sm mb-2">{prediction.formula || "Final = Σ(Factor × Weight)"}</div>
                <div className="text-xs text-blue-200 mt-2">Score Composition: {scoreComponents.blend_ratio || "Heuristic only"}</div>
                {scoreComponents.heuristic_score != null && (
                  <div className="text-xs text-blue-200">
                    Heuristic Score: {scoreComponents.heuristic_score}
                    {scoreComponents.ai_score != null && ` | AI Score: ${scoreComponents.ai_score}`}
                    {" → Blended: "}{prediction.placement_probability}
                  </div>
                )}
              </div>
            )}

            {prediction.benchmark && (
              <div className="mt-4 flex gap-4 flex-wrap">
                <div className="px-3 py-1.5 bg-white/10 border border-white/30 text-xs font-bold">📊 Avg Placement Rate: {prediction.benchmark.avg_placement_rate}%</div>
                <div className="px-3 py-1.5 bg-white/10 border border-white/30 text-xs font-bold">💰 Avg Package: {prediction.benchmark.avg_package}</div>
              </div>
            )}
          </div>

          {/* Factor Breakdown — Explainable AI Core */}
          {factorBreakdown.length > 0 && (
            <div className="bg-white border-3 border-black shadow-[6px_6px_0_#7209b7] p-6">
              <h2 className="text-lg font-black text-black uppercase mb-2">🧠 Explainable AI — Factor Breakdown</h2>
              <p className="text-sm text-gray-500 font-medium mb-4">
                Each factor contributes to your final score. Here&apos;s exactly how the AI arrived at {prediction.placement_probability}%.
              </p>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-sm font-black uppercase mb-3 text-[#7209b7]">Point Contributions</h3>
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={contributionData} layout="vertical" barCategoryGap="12%">
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
                      <XAxis type="number" tick={{ fontSize: 11 }} />
                      <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 11, fontWeight: 700 }} />
                      <Tooltip contentStyle={{ border: "2px solid #000", borderRadius: 0, boxShadow: "4px 4px 0 #000", fontWeight: 700 }} formatter={(v: any, name: any) => [`${v} pts`, String(name) === "contribution" ? "Contribution" : "Weight %"]} />
                      <Bar dataKey="contribution" stroke="#000" strokeWidth={1}>
                        {contributionData.map((_: any, i: number) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {factorChartData.length >= 3 && (
                  <div>
                    <h3 className="text-sm font-black uppercase mb-3 text-[#7209b7]">Normalized Scores</h3>
                    <ResponsiveContainer width="100%" height={260}>
                      <RadarChart data={factorChartData}>
                        <PolarGrid stroke="#ddd" />
                        <PolarAngleAxis dataKey="factor" tick={{ fontSize: 10, fontWeight: 700 }} />
                        <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 9 }} />
                        <Radar name="Score" dataKey="normalized" stroke="#4361ee" fill="#4361ee" fillOpacity={0.3} strokeWidth={2} />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              {/* Detailed Factor Cards */}
              <div className="mt-6 space-y-3">
                {factorBreakdown.map((f: any, i: number) => {
                  const impactColor = f.impact === "high" ? "#06d6a0" : f.impact === "medium" ? "#ffbe0b" : "#f72585";
                  return (
                    <div key={i} className="bg-white border-2 border-black p-4 shadow-[3px_3px_0_#1a1a1a]">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 flex items-center justify-center text-white font-black text-xs border-2 border-black" style={{ backgroundColor: COLORS[i % COLORS.length] }}>{f.weight_pct}</div>
                          <div>
                            <span className="font-black text-sm text-black">{f.factor}</span>
                            <span className="ml-2 text-xs font-bold text-gray-500">({f.raw_value})</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 text-xs font-bold border-2 border-black" style={{ backgroundColor: impactColor }}>{f.impact} impact</span>
                          <span className="text-lg font-black" style={{ color: COLORS[i % COLORS.length] }}>+{f.contribution}</span>
                        </div>
                      </div>
                      <div className="w-full bg-gray-200 h-2.5 border border-black mb-2">
                        <div className="h-full transition-all" style={{ width: `${f.normalized}%`, backgroundColor: COLORS[i % COLORS.length] }} />
                      </div>
                      <p className="text-xs text-gray-600 font-medium">{f.explanation}</p>
                      {f.benchmark && <p className="text-xs text-[#7209b7] font-bold mt-1">📊 Benchmark: {f.benchmark}</p>}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Suggestions */}
          {prediction.suggestions && prediction.suggestions.length > 0 && (
            <div className="bg-white border-3 border-black shadow-[6px_6px_0_#ffbe0b] p-6">
              <h2 className="text-lg font-black text-black uppercase mb-4">💡 AI Suggestions to Improve</h2>
              <div className="space-y-2">
                {prediction.suggestions.map((s: string, i: number) => (
                  <div key={i} className="flex items-start gap-3 p-3 bg-[#ffbe0b]/10 border-2 border-[#ffbe0b]">
                    <span className="shrink-0 w-7 h-7 flex items-center justify-center bg-[#ffbe0b] text-black font-black text-sm border-2 border-black">{i + 1}</span>
                    <span className="text-sm font-medium text-gray-700">{s}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* Role Recommendations */}
      {recommendations?.recommended_roles && recommendations.recommended_roles.length > 0 && (
        <>
          <div className="bg-white border-3 border-black p-6 shadow-[6px_6px_0_#06d6a0]">
            <h2 className="text-lg font-black text-black uppercase mb-4">📊 Role Match Scores</h2>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={roleChartData} layout="vertical" barCategoryGap="15%">
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
                <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} unit="%" />
                <YAxis dataKey="name" type="category" width={140} tick={{ fontSize: 11, fontWeight: 700 }} />
                <Tooltip contentStyle={{ border: "2px solid #000", borderRadius: 0, boxShadow: "4px 4px 0 #000", fontWeight: 700 }} />
                <Bar dataKey="score" stroke="#000" strokeWidth={1}>
                  {roleChartData.map((_: any, i: number) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Enhanced Role Cards */}
          <div className="bg-white border-3 border-black p-6 shadow-[6px_6px_0_#1a1a1a]">
            <h2 className="text-lg font-black text-black uppercase mb-4">🎯 Recommended Roles — Explained</h2>
            <div className="space-y-4">
              {recommendations.recommended_roles.map((role: any, i: number) => {
                const demandColor = role.industry_demand === "High" ? "#06d6a0" : role.industry_demand === "Medium" ? "#ffbe0b" : "#f72585";
                return (
                  <div key={i} className="bg-white border-2 border-black p-5 shadow-[4px_4px_0_#1a1a1a] hover:shadow-[6px_6px_0_#1a1a1a] hover:-translate-x-px hover:-translate-y-px transition-all">
                    <div className="flex items-start justify-between mb-3 flex-wrap gap-2">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 flex items-center justify-center text-white font-black text-lg border-3 border-black" style={{ backgroundColor: COLORS[i % COLORS.length] }}>#{i + 1}</div>
                        <div>
                          <h3 className="font-black text-black text-lg">{role.role || role}</h3>
                          {role.score != null && (
                            <div className="flex items-center gap-2 mt-0.5">
                              <div className="w-24 bg-gray-200 h-2 border border-black">
                                <div className="h-full" style={{ width: `${role.score}%`, backgroundColor: COLORS[i % COLORS.length] }} />
                              </div>
                              <span className="text-sm font-bold" style={{ color: COLORS[i % COLORS.length] }}>{role.score}% match</span>
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        {role.salary_range && (
                          <span className="px-2.5 py-1 text-xs font-bold bg-[#4361ee]/15 text-[#4361ee] border-2 border-[#4361ee]">💰 {role.salary_range}</span>
                        )}
                        {role.industry_demand && (
                          <span className="px-2.5 py-1 text-xs font-bold border-2 border-black" style={{ backgroundColor: demandColor }}>📈 {role.industry_demand} Demand</span>
                        )}
                      </div>
                    </div>

                    {role.why_match && (
                      <div className="mb-3 p-3 bg-[#7209b7]/8 border-2 border-[#7209b7]/30">
                        <span className="text-xs font-black text-[#7209b7] uppercase">🧠 Why This Role? </span>
                        <span className="text-sm font-medium text-gray-700">{role.why_match}</span>
                      </div>
                    )}

                    {role.reason && !role.why_match && (
                      <p className="text-sm text-gray-600 font-medium mb-3">{role.reason}</p>
                    )}

                    {role.skills_needed && role.skills_needed.length > 0 && (
                      <div>
                        <span className="text-xs font-black text-gray-500 uppercase">Skills Needed: </span>
                        <div className="flex flex-wrap gap-1.5 mt-1">
                          {role.skills_needed.map((s: string, j: number) => (
                            <span key={j} className="px-2 py-0.5 text-xs font-bold bg-gray-100 text-gray-700 border border-gray-400">{s}</span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* Skill Gaps */}
      {recommendations?.skill_gaps && recommendations.skill_gaps.length > 0 && (
        <div className="bg-white border-3 border-black p-6 shadow-[6px_6px_0_#f72585]">
          <h2 className="text-lg font-black text-black uppercase mb-4">📚 Skill Gaps to Address</h2>
          <p className="text-sm text-gray-500 font-medium mb-3">These in-demand skills are missing from your profile. Adding them could improve your match scores.</p>
          <div className="flex flex-wrap gap-2">
            {recommendations.skill_gaps.map((skill: string, i: number) => (
              <span key={i} className="px-3 py-1.5 text-sm font-bold bg-[#f72585]/15 text-[#f72585] border-2 border-[#f72585]">{skill}</span>
            ))}
          </div>
        </div>
      )}

      {!prediction && !recommendations && (
        <div className="text-center py-16 text-gray-500 bg-white border-3 border-black shadow-[6px_6px_0_#1a1a1a]">
          <div className="text-4xl mb-3">🤖</div>
          <p className="font-bold text-lg text-black">Complete your profile to unlock AI insights</p>
          <p className="font-medium mt-1 text-sm">Add your skills, CGPA, experience, and projects for personalized recommendations.</p>
        </div>
      )}
    </div>
  );
}
