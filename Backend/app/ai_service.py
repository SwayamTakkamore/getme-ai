"""
GetMe.ai — AI Service powered by OpenRouter
Uses OpenAI-compatible SDK pointed at OpenRouter for:
  1. Resume ↔ JD scoring
  2. Role recommendations from skills
  3. Placement prediction with AI-enhanced insights
  4. Skill gap analysis
  5. Resume text extraction analysis
"""
import json
import logging
import random
from openai import OpenAI
from app.config import settings

logger = logging.getLogger("getmeai.ai")

# ── OpenRouter Client ──
_client = None


def _get_client() -> OpenAI:
    global _client
    if _client is None:
        _client = OpenAI(
            base_url="https://openrouter.ai/api/v1",
            api_key=settings.OPENROUTER_API_KEY,
        )
    return _client


def _is_ai_available() -> bool:
    return bool(settings.OPENROUTER_API_KEY)


def _chat(system_prompt: str, user_prompt: str, max_tokens: int = 1024) -> str:
    """Send a chat completion to OpenRouter and return the text."""
    try:
        client = _get_client()
        resp = client.chat.completions.create(
            model=settings.OPENROUTER_MODEL,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            max_tokens=max_tokens,
            temperature=0.4,
        )
        return resp.choices[0].message.content.strip()
    except Exception as e:
        logger.warning(f"OpenRouter API error: {e}")
        return ""


def _parse_json(text: str) -> dict | list | None:
    """Extract JSON from LLM response (handles ```json fences)."""
    if not text:
        return None
    # Strip markdown code fences
    cleaned = text.strip()
    if cleaned.startswith("```"):
        lines = cleaned.split("\n")
        # Remove first and last lines (fences)
        lines = [l for l in lines if not l.strip().startswith("```")]
        cleaned = "\n".join(lines)
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        # Try to find JSON object/array in text
        for start_char, end_char in [("{", "}"), ("[", "]")]:
            start = cleaned.find(start_char)
            end = cleaned.rfind(end_char)
            if start != -1 and end != -1 and end > start:
                try:
                    return json.loads(cleaned[start:end + 1])
                except json.JSONDecodeError:
                    continue
        return None


# ============================================================
#  1. RESUME ↔ JD SCORING
# ============================================================

def ai_resume_score(resume_text: str, jd_text: str) -> float:
    """Score a resume against a job description using AI. Returns 0-100."""
    if not resume_text or not jd_text:
        return random.uniform(40, 60)

    if not _is_ai_available():
        return _fallback_resume_score(resume_text, jd_text)

    system = (
        "You are an expert technical recruiter AI. Score the resume against the job description. "
        "Return ONLY a JSON object: {\"score\": <number 0-100>, \"reasoning\": \"<1 sentence>\"}"
    )
    user = (
        f"## Job Description\n{jd_text[:2000]}\n\n"
        f"## Resume\n{resume_text[:3000]}\n\n"
        "Score this resume's relevance to the JD on a 0-100 scale. "
        "Consider: skill match, experience relevance, education, keyword overlap, and overall fit."
    )
    raw = _chat(system, user, max_tokens=200)
    parsed = _parse_json(raw)
    if parsed and isinstance(parsed, dict) and "score" in parsed:
        return max(0, min(100, round(float(parsed["score"]), 2)))
    return _fallback_resume_score(resume_text, jd_text)


def _fallback_resume_score(resume_text: str, jd_text: str) -> float:
    """Keyword-overlap fallback when AI is unavailable."""
    resume_words = set(resume_text.lower().split())
    jd_words = set(jd_text.lower().split())
    if not jd_words:
        return 50.0
    overlap = len(resume_words & jd_words)
    score = min(100, (overlap / max(len(jd_words), 1)) * 100 + random.uniform(10, 30))
    return round(score, 2)


# ============================================================
#  2. AI ROLE RECOMMENDATIONS
# ============================================================

def ai_recommend_roles(skills: str) -> list:
    """Recommend top career roles based on student skills."""
    if not skills or not skills.strip():
        return [{"role": "Software Developer", "score": 50, "reason": "General recommendation — add your skills for personalised suggestions"}]

    if not _is_ai_available():
        return _fallback_recommend_roles(skills)

    system = (
        "You are a career advisor AI for engineering placement students in India. "
        "Return ONLY a JSON array of 5 role objects: "
        '[{"role": "...", "score": <50-98>, "reason": "1 sentence why this role fits"}]'
    )
    user = (
        f"Student skills: {skills}\n\n"
        "Recommend the top 5 career roles this student should target in campus placements. "
        "Consider current Indian IT/tech market demand. Score reflects confidence of fit (50-98)."
    )
    raw = _chat(system, user, max_tokens=600)
    parsed = _parse_json(raw)
    if parsed and isinstance(parsed, list) and len(parsed) > 0:
        result = []
        for item in parsed[:5]:
            if isinstance(item, dict) and "role" in item:
                result.append({
                    "role": item.get("role", "Unknown"),
                    "score": max(10, min(100, int(item.get("score", 50)))),
                    "reason": item.get("reason", "AI recommendation"),
                })
        if result:
            return result
    return _fallback_recommend_roles(skills)


def _fallback_recommend_roles(skills: str) -> list:
    """Keyword-based fallback."""
    skill_set = [s.strip().lower() for s in skills.split(",") if s.strip()]
    role_map = {
        "python": ["Backend Developer", "Data Scientist", "ML Engineer"],
        "javascript": ["Frontend Developer", "Full-Stack Developer"],
        "react": ["Frontend Developer", "UI Engineer"],
        "java": ["Backend Developer", "Android Developer"],
        "machine learning": ["ML Engineer", "Data Scientist", "AI Researcher"],
        "sql": ["Data Analyst", "Backend Developer", "DBA"],
        "c++": ["Systems Engineer", "Game Developer", "Embedded Engineer"],
        "aws": ["Cloud Engineer", "DevOps Engineer"],
        "docker": ["DevOps Engineer", "Platform Engineer"],
        "figma": ["UI/UX Designer"],
        "html": ["Frontend Developer", "Web Developer"],
        "css": ["Frontend Developer", "UI Engineer"],
        "node": ["Backend Developer", "Full-Stack Developer"],
    }
    recommended = {}
    for sk in skill_set:
        for key, roles in role_map.items():
            if key in sk:
                for r in roles:
                    recommended[r] = recommended.get(r, 0) + 1
    if not recommended:
        return [{"role": "Software Developer", "score": 50, "reason": "General recommendation"}]
    sorted_roles = sorted(recommended.items(), key=lambda x: x[1], reverse=True)[:5]
    max_count = sorted_roles[0][1] if sorted_roles else 1
    return [
        {"role": r, "score": round((c / max_count) * 100), "reason": f"Matched {c} of your skills"}
        for r, c in sorted_roles
    ]


# ============================================================
#  7. AI JOB DESCRIPTION GENERATOR
# ============================================================

def ai_generate_jd(role_title: str, company_name: str, skills: str = "", package: str = "", extra: str = "") -> dict:
    """Generate a structured job description using AI."""
    if not _is_ai_available():
        return _fallback_generate_jd(role_title, company_name, skills, package)

    system = (
        "You are an expert HR content writer. Generate a professional job description for campus hiring in India. "
        "Return ONLY a JSON object with these keys: "
        '{"summary": "...", "responsibilities": ["..."], "requirements": ["..."], "preferred": ["..."], '
        '"benefits": ["..."], "full_jd": "complete formatted JD text"}'
    )
    user = (
        f"Company: {company_name}\n"
        f"Role: {role_title}\n"
        f"Key Skills: {skills or 'Not specified'}\n"
        f"Package: {package or 'Competitive'}\n"
        f"Additional Notes: {extra or 'None'}\n\n"
        "Generate a compelling campus recruitment job description with summary, "
        "5-7 responsibilities, 4-6 requirements, 3-4 preferred qualifications, and 4-5 benefits."
    )
    raw = _chat(system, user, max_tokens=1500)
    parsed = _parse_json(raw)
    if parsed and isinstance(parsed, dict) and "summary" in parsed:
        return parsed
    return _fallback_generate_jd(role_title, company_name, skills, package)


def _fallback_generate_jd(role_title: str, company_name: str, skills: str = "", package: str = "") -> dict:
    """Fallback JD generation without AI."""
    skill_list = [s.strip() for s in skills.split(",") if s.strip()] if skills else ["Programming", "Problem Solving"]
    return {
        "summary": f"{company_name} is hiring a {role_title} through campus placements. Join our team and kickstart your career in technology.",
        "responsibilities": [
            f"Work as a {role_title} in a dynamic team environment",
            "Collaborate with cross-functional teams on projects",
            "Write clean, maintainable, and efficient code",
            "Participate in code reviews and technical discussions",
            "Learn and adapt to new technologies quickly",
        ],
        "requirements": [
            "B.Tech/B.E. in Computer Science or related field",
            f"Strong knowledge of: {', '.join(skill_list[:3])}",
            "Good problem-solving and analytical skills",
            "Excellent communication and teamwork abilities",
        ],
        "preferred": [
            "Prior internship experience in relevant domain",
            "Personal projects or open-source contributions",
            f"Certifications in {skill_list[0] if skill_list else 'relevant technologies'}",
        ],
        "benefits": [
            f"Competitive package: {package or 'As per industry standards'} LPA",
            "Learning & development budget",
            "Health insurance coverage",
            "Flexible work culture",
        ],
        "full_jd": (
            f"## {role_title} at {company_name}\n\n"
            f"{company_name} is hiring a {role_title} through campus placements.\n\n"
            f"**Key Skills:** {', '.join(skill_list)}\n\n"
            f"**Package:** {package or 'Competitive'} LPA\n\n"
            "We are looking for enthusiastic graduates to join our team."
        ),
    }


# ============================================================
#  8. AI CANDIDATE RANKING & INSIGHTS
# ============================================================

def ai_candidate_insights(candidates: list, jd_text: str) -> list:
    """Generate AI insights for a batch of candidates against a JD."""
    if not candidates:
        return []
    if not _is_ai_available() or not jd_text:
        return [{"user_id": c.get("user_id"), "insight": "AI unavailable", "fit_label": "Needs Review"} for c in candidates]

    candidate_summaries = "\n".join([
        f"- ID:{c.get('user_id')} Name:{c.get('name','')} Skills:{c.get('skills','')} CGPA:{c.get('cgpa',0)} Score:{c.get('final_score',0)}"
        for c in candidates[:20]
    ])
    system = (
        "You are a hiring analyst. For each candidate, provide a 1-sentence insight and a fit label "
        "(Strong Fit / Good Fit / Average / Weak Fit). "
        'Return a JSON array: [{"user_id": <int>, "insight": "...", "fit_label": "..."}]'
    )
    user = f"## JD\n{jd_text[:1500]}\n\n## Candidates\n{candidate_summaries}"
    raw = _chat(system, user, max_tokens=1200)
    parsed = _parse_json(raw)
    if parsed and isinstance(parsed, list):
        return parsed
    return [{"user_id": c.get("user_id"), "insight": "AI analysis pending", "fit_label": "Needs Review"} for c in candidates]

# ============================================================
#  3. AI PLACEMENT PREDICTION
# ============================================================

def ai_predict_placement(profile) -> dict:
    """Predict placement probability with AI-enhanced insights."""
    if not profile:
        return {
            "placement_probability": 50, "confidence": "low",
            "predicted_package_range": "3-5 LPA",
            "factors": [], "suggestions": ["Complete your profile to get better predictions"],
        }

    # Always compute the heuristic baseline
    base = _heuristic_predict(profile)

    if not _is_ai_available():
        return base

    # Ask AI for enhanced suggestions and package prediction
    skill_count = len([s for s in profile.skills.split(",") if s.strip()]) if profile.skills else 0
    system = (
        "You are a placement prediction AI for Indian engineering students. "
        "Return ONLY a JSON object with: "
        '{"ai_probability": <number 10-98>, "predicted_package_range": "X-Y LPA", '
        '"suggestions": ["suggestion1", "suggestion2", "suggestion3"], '
        '"confidence": "high"|"medium"|"low"}'
    )
    user = (
        f"Student Profile:\n"
        f"- CGPA: {profile.cgpa}/{profile.gpa_scale}\n"
        f"- Branch: {profile.branch}\n"
        f"- Degree: {profile.degree}\n"
        f"- Skills: {profile.skills or 'None listed'}\n"
        f"- Projects: {profile.projects_count}\n"
        f"- Certifications: {profile.certifications_count}\n"
        f"- Experience: {profile.experience_months} months\n"
        f"- 10th: {profile.tenth_score}%, 12th: {profile.twelfth_score}%\n"
        f"- Bio: {profile.bio[:300] if profile.bio else 'Not provided'}\n\n"
        "Predict placement probability, expected package range (Indian LPA), and give 3 actionable suggestions."
    )
    raw = _chat(system, user, max_tokens=500)
    parsed = _parse_json(raw)
    if parsed and isinstance(parsed, dict):
        # Blend AI probability with heuristic (60% AI, 40% heuristic)
        ai_prob = parsed.get("ai_probability")
        if ai_prob is not None:
            blended = round(0.6 * float(ai_prob) + 0.4 * base["placement_probability"])
            base["placement_probability"] = max(10, min(98, blended))
        if parsed.get("predicted_package_range"):
            base["predicted_package_range"] = parsed["predicted_package_range"]
        if parsed.get("suggestions"):
            base["suggestions"] = parsed["suggestions"][:5]
        if parsed.get("confidence"):
            base["confidence"] = parsed["confidence"]
    return base


def _heuristic_predict(profile) -> dict:
    """Weighted heuristic baseline prediction."""
    score = 0.0
    factors = []
    suggestions = []
    cgpa_norm = (profile.cgpa / profile.gpa_scale) * 100 if profile.gpa_scale else 0
    score += cgpa_norm * 0.3
    factors.append({"factor": "CGPA", "value": profile.cgpa, "impact": "high" if cgpa_norm > 70 else "medium"})
    if cgpa_norm < 70:
        suggestions.append("Improve your CGPA — aim for 7.5+ on a 10-point scale")
    skill_count = len([s for s in profile.skills.split(",") if s.strip()]) if profile.skills else 0
    skill_score = min(100, skill_count * 12)
    score += skill_score * 0.25
    factors.append({"factor": "Skills", "value": skill_count, "impact": "high" if skill_count >= 5 else "low"})
    if skill_count < 5:
        suggestions.append("Add more in-demand skills — Python, JavaScript, SQL, Cloud, Docker are highly valued")
    proj_score = min(100, profile.projects_count * 20)
    score += proj_score * 0.15
    factors.append({"factor": "Projects", "value": profile.projects_count, "impact": "medium"})
    if profile.projects_count < 3:
        suggestions.append("Build more projects — aim for at least 3 significant projects on GitHub")
    cert_score = min(100, profile.certifications_count * 25)
    score += cert_score * 0.1
    factors.append({"factor": "Certifications", "value": profile.certifications_count, "impact": "medium"})
    if profile.certifications_count < 2:
        suggestions.append("Earn relevant certifications — AWS, Google, or Microsoft certifications boost your profile")
    exp_score = min(100, profile.experience_months * 8)
    score += exp_score * 0.1
    factors.append({"factor": "Experience (months)", "value": profile.experience_months, "impact": "medium"})
    if profile.experience_months < 3:
        suggestions.append("Gain internship experience — even 2-3 months of relevant experience helps significantly")
    acad_score = ((profile.tenth_score + profile.twelfth_score) / 2)
    score += acad_score * 0.1
    factors.append({"factor": "Academics (10th+12th avg)", "value": round(acad_score, 1), "impact": "low"})

    prob = max(10, min(98, round(score)))
    filled = sum([1 for x in [profile.cgpa > 0, skill_count > 0, profile.projects_count > 0, profile.certifications_count > 0, profile.experience_months > 0, profile.tenth_score > 0] if x])
    confidence = "high" if filled >= 5 else "medium" if filled >= 3 else "low"
    if prob >= 80:
        pkg_range = "8-15 LPA"
    elif prob >= 60:
        pkg_range = "5-8 LPA"
    elif prob >= 40:
        pkg_range = "3-5 LPA"
    else:
        pkg_range = "2-4 LPA"

    return {"placement_probability": prob, "confidence": confidence, "predicted_package_range": pkg_range, "factors": factors, "suggestions": suggestions[:5]}


# ============================================================
#  4. SKILL GAP ANALYSIS
# ============================================================

def ai_skill_gap(student_skills: str, campaign_required_skills: str, role_title: str) -> dict:
    """Analyse the skill gap between a student and a specific campaign."""
    student_set = set(s.strip().lower() for s in student_skills.split(",") if s.strip()) if student_skills else set()
    required_set = set(s.strip().lower() for s in campaign_required_skills.split(",") if s.strip()) if campaign_required_skills else set()

    matched = sorted(list(student_set & required_set))
    missing = sorted(list(required_set - student_set))
    extra = sorted(list(student_set - required_set))
    match_pct = round(len(matched) / max(len(required_set), 1) * 100)

    base = {
        "match_percentage": match_pct,
        "matched_skills": matched,
        "missing_skills": missing,
        "extra_skills": extra,
        "learning_plan": [],
    }

    if not _is_ai_available() or not missing:
        # Provide generic learning plan
        base["learning_plan"] = [
            {"skill": s.title(), "resource": "Explore on YouTube / Coursera", "time_estimate": "1-2 weeks"}
            for s in missing[:5]
        ]
        return base

    system = (
        "You are a learning advisor. Return ONLY a JSON array of learning items: "
        '[{"skill": "...", "resource": "specific course/platform", "time_estimate": "X days/weeks"}]'
    )
    user = (
        f"Role: {role_title}\n"
        f"Missing skills: {', '.join(missing)}\n"
        f"Already known: {', '.join(matched) if matched else 'None'}\n\n"
        "For each missing skill, suggest the best free/affordable resource and realistic time to learn."
    )
    raw = _chat(system, user, max_tokens=600)
    parsed = _parse_json(raw)
    if parsed and isinstance(parsed, list):
        base["learning_plan"] = parsed[:8]
    else:
        base["learning_plan"] = [
            {"skill": s.title(), "resource": "Explore on YouTube / Coursera", "time_estimate": "1-2 weeks"}
            for s in missing[:5]
        ]
    return base


# ============================================================
#  5. RESUME ANALYSIS (from uploaded PDF text)
# ============================================================

def ai_analyze_resume(resume_text: str) -> dict:
    """Deep analysis of resume text — extract skills, strengths, weaknesses."""
    if not resume_text or not resume_text.strip():
        return {"extracted_skills": [], "strengths": [], "weaknesses": [], "summary": "No resume text provided."}

    if not _is_ai_available():
        # Simple keyword extraction fallback
        common_skills = ["python", "java", "javascript", "react", "sql", "aws", "docker", "c++",
                         "node", "html", "css", "git", "machine learning", "tensorflow", "mongodb",
                         "typescript", "kubernetes", "figma", "spring", "angular", "vue", "flask",
                         "django", "fastapi", "express", "postgresql", "mysql", "redis", "linux"]
        text_lower = resume_text.lower()
        found = [s for s in common_skills if s in text_lower]
        return {
            "extracted_skills": found,
            "strengths": ["Skills detected from resume"],
            "weaknesses": ["Unable to perform deep analysis without AI — add your OpenRouter API key"],
            "summary": f"Found {len(found)} technical skills in resume.",
        }

    system = (
        "You are a resume analyst AI for campus placement in India. "
        "Return ONLY a JSON object: "
        '{"extracted_skills": ["skill1", ...], "strengths": ["strength1", ...], '
        '"weaknesses": ["weakness1", ...], "summary": "2-3 sentence overall assessment"}'
    )
    user = f"Analyze this resume:\n\n{resume_text[:4000]}"
    raw = _chat(system, user, max_tokens=800)
    parsed = _parse_json(raw)
    if parsed and isinstance(parsed, dict):
        return {
            "extracted_skills": parsed.get("extracted_skills", []),
            "strengths": parsed.get("strengths", []),
            "weaknesses": parsed.get("weaknesses", []),
            "summary": parsed.get("summary", "Analysis complete."),
        }
    return {"extracted_skills": [], "strengths": [], "weaknesses": [], "summary": "Analysis failed."}


# ============================================================
#  6. DETAILED RESUME ANALYSIS (with section scores & ATS)
# ============================================================

def ai_detailed_resume_analysis(resume_text: str) -> dict:
    """
    Comprehensive resume analysis: overall score, section-by-section scores,
    ATS compatibility, categorized skills, and actionable improvement tips.
    """
    if not resume_text or not resume_text.strip():
        return _empty_detailed_analysis("No resume text provided.")

    if not _is_ai_available():
        return _fallback_detailed_analysis(resume_text)

    system = (
        "You are an expert resume reviewer for Indian campus placements and ATS systems. "
        "Analyse this resume THOROUGHLY and return ONLY a JSON object with these keys:\n"
        "{\n"
        '  "overall_score": <integer 0-100>,\n'
        '  "section_scores": {\n'
        '    "contact_info": {"score": <0-100>, "feedback": "..."},\n'
        '    "education": {"score": <0-100>, "feedback": "..."},\n'
        '    "skills": {"score": <0-100>, "feedback": "..."},\n'
        '    "experience": {"score": <0-100>, "feedback": "..."},\n'
        '    "projects": {"score": <0-100>, "feedback": "..."},\n'
        '    "formatting": {"score": <0-100>, "feedback": "..."}\n'
        "  },\n"
        '  "ats_score": <integer 0-100>,\n'
        '  "ats_issues": ["issue1", "issue2"],\n'
        '  "extracted_skills": {"technical": ["skill",...], "soft": ["skill",...], "tools": ["tool",...]},\n'
        '  "strengths": ["strength1", "strength2", ...],\n'
        '  "weaknesses": ["weakness1", "weakness2", ...],\n'
        '  "improvement_tips": [{"area": "...", "tip": "...", "priority": "high"|"medium"|"low"}, ...],\n'
        '  "summary": "2-3 sentence overall assessment",\n'
        '  "keyword_density": {"top_keywords": [{"word": "...", "count": <int>}, ...]}\n'
        "}"
    )
    user = f"Analyze this resume thoroughly:\n\n{resume_text[:5000]}"
    raw = _chat(system, user, max_tokens=1500)
    parsed = _parse_json(raw)
    if parsed and isinstance(parsed, dict):
        return _normalize_detailed_analysis(parsed)
    return _fallback_detailed_analysis(resume_text)


def _empty_detailed_analysis(msg: str) -> dict:
    return {
        "overall_score": 0,
        "section_scores": {},
        "ats_score": 0,
        "ats_issues": [],
        "extracted_skills": {"technical": [], "soft": [], "tools": []},
        "strengths": [],
        "weaknesses": [],
        "improvement_tips": [],
        "summary": msg,
        "keyword_density": {"top_keywords": []},
    }


def _normalize_detailed_analysis(data: dict) -> dict:
    """Ensure all expected keys are present and clamped."""
    sections = data.get("section_scores", {})
    for key in ["contact_info", "education", "skills", "experience", "projects", "formatting"]:
        if key not in sections:
            sections[key] = {"score": 0, "feedback": "Not detected"}
        else:
            if isinstance(sections[key], dict):
                sections[key]["score"] = max(0, min(100, int(sections[key].get("score", 0))))
            else:
                sections[key] = {"score": 0, "feedback": "Not detected"}

    skills = data.get("extracted_skills", {})
    if isinstance(skills, list):
        skills = {"technical": skills, "soft": [], "tools": []}
    elif not isinstance(skills, dict):
        skills = {"technical": [], "soft": [], "tools": []}
    for cat in ["technical", "soft", "tools"]:
        if cat not in skills or not isinstance(skills[cat], list):
            skills[cat] = []

    tips = data.get("improvement_tips", [])
    if isinstance(tips, list):
        tips = [
            {"area": t.get("area", "General"), "tip": t.get("tip", str(t)), "priority": t.get("priority", "medium")}
            if isinstance(t, dict) else {"area": "General", "tip": str(t), "priority": "medium"}
            for t in tips[:8]
        ]
    else:
        tips = []

    return {
        "overall_score": max(0, min(100, int(data.get("overall_score", 50)))),
        "section_scores": sections,
        "ats_score": max(0, min(100, int(data.get("ats_score", 50)))),
        "ats_issues": data.get("ats_issues", [])[:6] if isinstance(data.get("ats_issues"), list) else [],
        "extracted_skills": skills,
        "strengths": data.get("strengths", [])[:6] if isinstance(data.get("strengths"), list) else [],
        "weaknesses": data.get("weaknesses", [])[:6] if isinstance(data.get("weaknesses"), list) else [],
        "improvement_tips": tips,
        "summary": data.get("summary", "Analysis complete."),
        "keyword_density": data.get("keyword_density", {"top_keywords": []}),
    }


def _fallback_detailed_analysis(resume_text: str) -> dict:
    """Keyword-based fallback for detailed analysis."""
    text_lower = resume_text.lower()
    tech_skills = ["python", "java", "javascript", "react", "sql", "aws", "docker", "c++",
                   "node", "html", "css", "git", "machine learning", "tensorflow", "mongodb",
                   "typescript", "kubernetes", "figma", "spring", "angular", "vue", "flask",
                   "django", "fastapi", "express", "postgresql", "mysql", "redis", "linux",
                   "go", "rust", "swift", "kotlin", "flutter", "dart"]
    soft_skills = ["communication", "teamwork", "leadership", "problem solving", "analytical",
                   "creative", "adaptable", "organized", "collaboration"]
    tools = ["git", "jira", "vscode", "intellij", "postman", "jenkins", "github", "gitlab",
             "slack", "docker", "aws", "gcp", "azure", "heroku", "vercel", "netlify"]

    found_tech = [s for s in tech_skills if s in text_lower]
    found_soft = [s for s in soft_skills if s in text_lower]
    found_tools = [s for s in tools if s in text_lower]

    # Heuristic section scores
    has_email = "@" in resume_text
    has_phone = any(c.isdigit() for c in resume_text[:500])
    has_edu = any(w in text_lower for w in ["university", "college", "b.tech", "btech", "degree", "cgpa", "gpa"])
    has_exp = any(w in text_lower for w in ["intern", "experience", "worked", "company", "role"])
    has_proj = any(w in text_lower for w in ["project", "built", "developed", "created", "implemented"])
    word_count = len(resume_text.split())

    section_scores = {
        "contact_info": {"score": 80 if (has_email and has_phone) else 40 if has_email else 20, "feedback": "Contact details " + ("present" if has_email else "missing or incomplete")},
        "education": {"score": 75 if has_edu else 25, "feedback": "Education section " + ("detected" if has_edu else "not clearly listed")},
        "skills": {"score": min(90, len(found_tech) * 10 + 20), "feedback": f"Found {len(found_tech)} technical skills"},
        "experience": {"score": 70 if has_exp else 20, "feedback": "Experience " + ("mentioned" if has_exp else "section missing — add internships")},
        "projects": {"score": 70 if has_proj else 15, "feedback": "Projects " + ("described" if has_proj else "not listed — add project details")},
        "formatting": {"score": 70 if 200 < word_count < 1500 else 45, "feedback": f"Resume is {word_count} words" + (" — good length" if 200 < word_count < 1500 else " — consider adjusting length")},
    }

    overall = round(sum(s["score"] for s in section_scores.values()) / 6)
    ats_score = round(overall * 0.9 + (len(found_tech) * 2))
    ats_score = max(0, min(100, ats_score))

    strengths = []
    if found_tech:
        strengths.append(f"Has {len(found_tech)} identifiable technical skills")
    if has_proj:
        strengths.append("Lists project experience")
    if has_exp:
        strengths.append("Has work/internship experience")
    if has_edu:
        strengths.append("Education details present")

    weaknesses = []
    if not found_tech:
        weaknesses.append("No technical skills detected")
    if not has_proj:
        weaknesses.append("No project section found")
    if not has_exp:
        weaknesses.append("No experience/internship section")
    if word_count < 200:
        weaknesses.append("Resume appears too short")
    if word_count > 1500:
        weaknesses.append("Resume may be too long for ATS")

    tips = []
    if not has_proj:
        tips.append({"area": "Projects", "tip": "Add 2-3 significant projects with tech stack, your role, and outcomes", "priority": "high"})
    if len(found_tech) < 5:
        tips.append({"area": "Skills", "tip": "List more technical skills — aim for 8-12 relevant technologies", "priority": "high"})
    if not has_exp:
        tips.append({"area": "Experience", "tip": "Add internship or freelance experience with quantified achievements", "priority": "high"})
    tips.append({"area": "Keywords", "tip": "Mirror keywords from job descriptions you're targeting", "priority": "medium"})
    if not found_soft:
        tips.append({"area": "Soft Skills", "tip": "Mention soft skills like teamwork, communication, leadership", "priority": "low"})

    words = text_lower.split()
    freq = {}
    stop = {"the", "a", "an", "in", "on", "at", "to", "for", "of", "and", "is", "it", "with", "as", "by", "or", "i", "my", "was", "are", "be", "this", "that", "from", "have", "has"}
    for w in words:
        w = w.strip(".,;:()[]{}\"'")
        if len(w) > 2 and w not in stop:
            freq[w] = freq.get(w, 0) + 1
    top_keywords = sorted(freq.items(), key=lambda x: x[1], reverse=True)[:10]

    return {
        "overall_score": overall,
        "section_scores": section_scores,
        "ats_score": ats_score,
        "ats_issues": [w for w in weaknesses[:4]],
        "extracted_skills": {"technical": found_tech, "soft": found_soft, "tools": found_tools},
        "strengths": strengths,
        "weaknesses": weaknesses,
        "improvement_tips": tips,
        "summary": f"Resume analysis found {len(found_tech)} technical skills, {len(found_soft)} soft skills. Overall score: {overall}/100.",
        "keyword_density": {"top_keywords": [{"word": w, "count": c} for w, c in top_keywords]},
    }


# ============================================================
#  7. EXPLAINABLE AI SCORE BREAKDOWN
# ============================================================

def ai_explainable_prediction(profile) -> dict:
    """
    Enhanced placement prediction with full explainability:
    - Shows each factor's weight, raw value, normalized score, and contribution
    - Provides the exact scoring formula used
    - Includes comparison benchmarks and confidence reasoning
    """
    if not profile:
        return {
            "placement_probability": 50, "confidence": "low", "confidence_reasoning": "Profile is empty",
            "predicted_package_range": "3-5 LPA",
            "formula": "Final = Σ(Factor × Weight)",
            "factors": [],
            "factor_breakdown": [],
            "suggestions": ["Complete your profile to get better predictions"],
            "benchmark": {"avg_placement_rate": 72, "avg_package": "5.2 LPA"},
            "score_components": {"heuristic_score": 50, "ai_score": None, "blend_ratio": "60% AI + 40% Heuristic"},
        }

    # Heuristic breakdown with full detail
    breakdown = []
    total_score = 0.0

    # Factor 1: CGPA (30% weight)
    cgpa_norm = (profile.cgpa / profile.gpa_scale) * 100 if profile.gpa_scale and profile.cgpa else 0
    cgpa_contrib = round(cgpa_norm * 0.3, 1)
    total_score += cgpa_contrib
    breakdown.append({
        "factor": "CGPA",
        "raw_value": f"{profile.cgpa}/{profile.gpa_scale}",
        "normalized": round(cgpa_norm, 1),
        "weight": 0.30,
        "weight_pct": "30%",
        "contribution": cgpa_contrib,
        "impact": "high" if cgpa_norm > 70 else "medium" if cgpa_norm > 50 else "low",
        "explanation": f"Your CGPA {profile.cgpa} on a {profile.gpa_scale}-point scale normalizes to {round(cgpa_norm, 1)}/100. Contributes {cgpa_contrib} points (30% weight).",
        "benchmark": "Average placed student: 7.5/10 (75%)"
    })

    # Factor 2: Skills (25% weight)
    skill_count = len([s for s in profile.skills.split(",") if s.strip()]) if profile.skills else 0
    skill_norm = min(100, skill_count * 12)
    skill_contrib = round(skill_norm * 0.25, 1)
    total_score += skill_contrib
    breakdown.append({
        "factor": "Technical Skills",
        "raw_value": f"{skill_count} skills",
        "normalized": skill_norm,
        "weight": 0.25,
        "weight_pct": "25%",
        "contribution": skill_contrib,
        "impact": "high" if skill_count >= 5 else "medium" if skill_count >= 3 else "low",
        "explanation": f"You have {skill_count} skills listed. Each skill adds ~12 points (capped at 100). Contributes {skill_contrib} points (25% weight).",
        "benchmark": "Average placed student: 6-8 skills"
    })

    # Factor 3: Projects (15% weight)
    proj_norm = min(100, profile.projects_count * 20)
    proj_contrib = round(proj_norm * 0.15, 1)
    total_score += proj_contrib
    breakdown.append({
        "factor": "Projects",
        "raw_value": f"{profile.projects_count} projects",
        "normalized": proj_norm,
        "weight": 0.15,
        "weight_pct": "15%",
        "contribution": proj_contrib,
        "impact": "high" if profile.projects_count >= 4 else "medium" if profile.projects_count >= 2 else "low",
        "explanation": f"You have {profile.projects_count} projects. Each adds ~20 points. Contributes {proj_contrib} points (15% weight).",
        "benchmark": "Average placed student: 3-4 projects"
    })

    # Factor 4: Certifications (10% weight)
    cert_norm = min(100, profile.certifications_count * 25)
    cert_contrib = round(cert_norm * 0.10, 1)
    total_score += cert_contrib
    breakdown.append({
        "factor": "Certifications",
        "raw_value": f"{profile.certifications_count} certs",
        "normalized": cert_norm,
        "weight": 0.10,
        "weight_pct": "10%",
        "contribution": cert_contrib,
        "impact": "medium" if profile.certifications_count >= 2 else "low",
        "explanation": f"You have {profile.certifications_count} certifications. Each adds ~25 points. Contributes {cert_contrib} points (10% weight).",
        "benchmark": "Average placed student: 2 certifications"
    })

    # Factor 5: Experience (10% weight)
    exp_norm = min(100, profile.experience_months * 8)
    exp_contrib = round(exp_norm * 0.10, 1)
    total_score += exp_contrib
    breakdown.append({
        "factor": "Experience",
        "raw_value": f"{profile.experience_months} months",
        "normalized": exp_norm,
        "weight": 0.10,
        "weight_pct": "10%",
        "contribution": exp_contrib,
        "impact": "medium" if profile.experience_months >= 3 else "low",
        "explanation": f"You have {profile.experience_months} months experience. Each month adds ~8 points. Contributes {exp_contrib} points (10% weight).",
        "benchmark": "Average placed student: 3-6 months internship"
    })

    # Factor 6: Academics 10th+12th (10% weight)
    acad_avg = ((profile.tenth_score or 0) + (profile.twelfth_score or 0)) / 2
    acad_contrib = round(acad_avg * 0.10, 1)
    total_score += acad_contrib
    breakdown.append({
        "factor": "Academics (10th+12th)",
        "raw_value": f"{profile.tenth_score}% / {profile.twelfth_score}%",
        "normalized": round(acad_avg, 1),
        "weight": 0.10,
        "weight_pct": "10%",
        "contribution": acad_contrib,
        "impact": "low",
        "explanation": f"10th: {profile.tenth_score}%, 12th: {profile.twelfth_score}%. Average = {round(acad_avg, 1)}%. Contributes {acad_contrib} points (10% weight).",
        "benchmark": "Average placed student: 80-85% aggregate"
    })

    heuristic_score = max(10, min(98, round(total_score)))

    # Confidence reasoning
    filled = sum([1 for x in [profile.cgpa and profile.cgpa > 0, skill_count > 0, profile.projects_count > 0,
                               profile.certifications_count > 0, profile.experience_months > 0,
                               (profile.tenth_score or 0) > 0] if x])
    confidence = "high" if filled >= 5 else "medium" if filled >= 3 else "low"
    confidence_reasoning = (
        f"{filled}/6 profile sections filled. "
        + ("All major sections complete — high confidence prediction." if filled >= 5
           else "Some sections missing — complete them for higher accuracy." if filled >= 3
           else "Most sections empty — prediction is approximate.")
    )

    # AI enhancement
    ai_score = None
    ai_suggestions = []
    if _is_ai_available():
        system = (
            "You are a placement prediction AI. Return ONLY a JSON object: "
            '{"ai_probability": <10-98>, "predicted_package_range": "X-Y LPA", '
            '"suggestions": ["suggestion1", "suggestion2", "suggestion3"], '
            '"confidence": "high"|"medium"|"low", '
            '"confidence_reasoning": "1-2 sentences explaining confidence level"}'
        )
        user = (
            f"Student: CGPA {profile.cgpa}/{profile.gpa_scale}, Branch: {profile.branch}, "
            f"Skills: {profile.skills or 'None'}, Projects: {profile.projects_count}, "
            f"Certs: {profile.certifications_count}, Exp: {profile.experience_months}mo, "
            f"10th: {profile.tenth_score}%, 12th: {profile.twelfth_score}%"
        )
        raw = _chat(system, user, max_tokens=500)
        parsed = _parse_json(raw)
        if parsed and isinstance(parsed, dict):
            ai_score = parsed.get("ai_probability")
            ai_suggestions = parsed.get("suggestions", [])[:5]
            if parsed.get("predicted_package_range"):
                pkg_range = parsed["predicted_package_range"]
            else:
                pkg_range = _pkg_range(heuristic_score)
            if parsed.get("confidence"):
                confidence = parsed["confidence"]
            if parsed.get("confidence_reasoning"):
                confidence_reasoning = parsed["confidence_reasoning"]
        else:
            pkg_range = _pkg_range(heuristic_score)
    else:
        pkg_range = _pkg_range(heuristic_score)

    # Blend
    if ai_score is not None:
        final = max(10, min(98, round(0.6 * float(ai_score) + 0.4 * heuristic_score)))
    else:
        final = heuristic_score

    # Build simplified factors for legacy compatibility
    factors = [
        {"factor": b["factor"], "value": b["raw_value"], "impact": b["impact"]}
        for b in breakdown
    ]

    # Suggestions: AI if available, otherwise heuristic
    if not ai_suggestions:
        ai_suggestions = []
        if cgpa_norm < 70:
            ai_suggestions.append("Improve your CGPA — aim for 7.5+ on a 10-point scale")
        if skill_count < 5:
            ai_suggestions.append("Add more in-demand skills — Python, JavaScript, SQL, Cloud, Docker are highly valued")
        if profile.projects_count < 3:
            ai_suggestions.append("Build more projects — aim for at least 3 significant projects on GitHub")
        if profile.certifications_count < 2:
            ai_suggestions.append("Earn relevant certifications — AWS, Google, or Microsoft certs boost your profile")
        if profile.experience_months < 3:
            ai_suggestions.append("Gain internship experience — even 2-3 months of relevant experience helps")

    return {
        "placement_probability": final,
        "confidence": confidence,
        "confidence_reasoning": confidence_reasoning,
        "predicted_package_range": pkg_range,
        "formula": "Final Score = 0.6 × AI_Score + 0.4 × Σ(Factor_i × Weight_i)",
        "factors": factors,
        "factor_breakdown": breakdown,
        "suggestions": ai_suggestions[:5],
        "benchmark": {"avg_placement_rate": 72, "avg_package": "5.2 LPA"},
        "score_components": {
            "heuristic_score": heuristic_score,
            "ai_score": ai_score,
            "blend_ratio": "60% AI + 40% Heuristic" if ai_score is not None else "100% Heuristic (AI unavailable)",
        },
    }


def _pkg_range(score: int) -> str:
    if score >= 80:
        return "8-15 LPA"
    elif score >= 60:
        return "5-8 LPA"
    elif score >= 40:
        return "3-5 LPA"
    return "2-4 LPA"


# ============================================================
#  8. ENHANCED ROLE RECOMMENDATIONS
# ============================================================

def ai_enhanced_recommend_roles(skills: str, branch: str = "", cgpa: float = 0) -> list:
    """
    Enhanced role recommendations with explainability:
    each role includes skills_needed, industry_demand, salary_range, why_match explanation.
    """
    if not skills or not skills.strip():
        return [{
            "role": "Software Developer", "score": 50,
            "reason": "General recommendation — add skills for personalised suggestions",
            "skills_needed": ["Programming", "Problem Solving", "Data Structures"],
            "industry_demand": "High",
            "salary_range": "4-8 LPA",
            "why_match": "Default recommendation since no skills are listed.",
        }]

    if not _is_ai_available():
        return _fallback_enhanced_roles(skills)

    system = (
        "You are a career advisor AI for Indian engineering campus placements. "
        "Return ONLY a JSON array of 5 role objects:\n"
        '[{"role": "...", "score": <50-98>, "reason": "1 sentence", '
        '"skills_needed": ["skill1","skill2","skill3"], '
        '"industry_demand": "High"|"Medium"|"Low", '
        '"salary_range": "X-Y LPA", '
        '"why_match": "2-3 sentence detailed explanation of why this student fits this role"}]'
    )
    user = (
        f"Student skills: {skills}\n"
        f"Branch: {branch or 'Not specified'}\n"
        f"CGPA: {cgpa or 'Not specified'}\n\n"
        "Recommend top 5 career roles with detailed explanations."
    )
    raw = _chat(system, user, max_tokens=1200)
    parsed = _parse_json(raw)
    if parsed and isinstance(parsed, list) and len(parsed) > 0:
        result = []
        for item in parsed[:5]:
            if isinstance(item, dict) and "role" in item:
                result.append({
                    "role": item.get("role", "Unknown"),
                    "score": max(10, min(100, int(item.get("score", 50)))),
                    "reason": item.get("reason", "AI recommendation"),
                    "skills_needed": item.get("skills_needed", [])[:5] if isinstance(item.get("skills_needed"), list) else [],
                    "industry_demand": item.get("industry_demand", "Medium"),
                    "salary_range": item.get("salary_range", "4-8 LPA"),
                    "why_match": item.get("why_match", item.get("reason", "AI-based recommendation")),
                })
        if result:
            return result
    return _fallback_enhanced_roles(skills)


def _fallback_enhanced_roles(skills: str) -> list:
    """Enhanced keyword-based fallback with extra metadata."""
    skill_set = [s.strip().lower() for s in skills.split(",") if s.strip()]
    role_map = {
        "python": {"roles": ["Backend Developer", "Data Scientist", "ML Engineer"], "demand": "High", "salary": "5-12 LPA"},
        "javascript": {"roles": ["Frontend Developer", "Full-Stack Developer"], "demand": "High", "salary": "5-10 LPA"},
        "react": {"roles": ["Frontend Developer", "UI Engineer"], "demand": "High", "salary": "5-12 LPA"},
        "java": {"roles": ["Backend Developer", "Android Developer"], "demand": "High", "salary": "5-10 LPA"},
        "machine learning": {"roles": ["ML Engineer", "Data Scientist", "AI Researcher"], "demand": "High", "salary": "8-18 LPA"},
        "sql": {"roles": ["Data Analyst", "Backend Developer", "DBA"], "demand": "Medium", "salary": "4-8 LPA"},
        "c++": {"roles": ["Systems Engineer", "Game Developer", "Embedded Engineer"], "demand": "Medium", "salary": "5-10 LPA"},
        "aws": {"roles": ["Cloud Engineer", "DevOps Engineer"], "demand": "High", "salary": "6-15 LPA"},
        "docker": {"roles": ["DevOps Engineer", "Platform Engineer"], "demand": "High", "salary": "6-14 LPA"},
        "node": {"roles": ["Backend Developer", "Full-Stack Developer"], "demand": "High", "salary": "5-10 LPA"},
    }
    recommended = {}
    role_meta = {}
    for sk in skill_set:
        for key, info in role_map.items():
            if key in sk:
                for r in info["roles"]:
                    recommended[r] = recommended.get(r, 0) + 1
                    role_meta[r] = {"demand": info["demand"], "salary": info["salary"]}
    if not recommended:
        return [{
            "role": "Software Developer", "score": 50,
            "reason": "General recommendation",
            "skills_needed": ["Programming", "Problem Solving"],
            "industry_demand": "High", "salary_range": "4-8 LPA",
            "why_match": "Broad role suitable for most engineering graduates."
        }]
    sorted_roles = sorted(recommended.items(), key=lambda x: x[1], reverse=True)[:5]
    max_count = sorted_roles[0][1] if sorted_roles else 1
    return [
        {
            "role": r, "score": round((c / max_count) * 100),
            "reason": f"Matched {c} of your skills",
            "skills_needed": [s for s in skill_set if any(k in s for k in role_map.keys())][:4],
            "industry_demand": role_meta.get(r, {}).get("demand", "Medium"),
            "salary_range": role_meta.get(r, {}).get("salary", "4-8 LPA"),
            "why_match": f"Your skills directly align with {r} requirements. {c} skill(s) matched from your profile."
        }
        for r, c in sorted_roles
    ]

# ============================================================
#  10. AI ASSESSMENT QUESTION GENERATOR
# ============================================================

def ai_generate_assessment(
    title: str,
    num_questions: int = 10,
    difficulty: str = "medium",
    skills: str = "",
    jd_text: str = "",
    assessment_type: str = "mcq",
) -> list:
    """Generate assessment questions using AI. Returns list of question dicts."""
    if not _is_ai_available():
        return _fallback_generate_assessment(title, num_questions, difficulty, skills)

    system = (
        "You are an expert assessment creator for campus hiring in India. "
        "Generate unique, randomized multiple-choice questions. "
        "Return ONLY a JSON array of question objects with this structure:\n"
        '[{"question": "...", "options": ["A", "B", "C", "D"], "correct_answer": 0, "points": 10, "difficulty": "medium", "topic": "..."}]\n'
        "correct_answer is the 0-based index of the correct option. "
        "Make each question unique with shuffled answer positions. "
        "Vary topics across the skill areas requested."
    )
    user = (
        f"Assessment Title: {title}\n"
        f"Number of Questions: {num_questions}\n"
        f"Difficulty: {difficulty}\n"
        f"Skills to Test: {skills or 'General aptitude, logical reasoning, programming'}\n"
        f"Job Description Context: {jd_text[:1500] if jd_text else 'General campus placement'}\n\n"
        f"Generate exactly {num_questions} unique {assessment_type.upper()} questions. "
        "Mix topics across the skills listed. Make questions challenging but fair for fresh graduates. "
        "Ensure each question has exactly 4 options with one correct answer."
    )
    raw = _chat(system, user, max_tokens=3000)
    parsed = _parse_json(raw)
    if parsed and isinstance(parsed, list) and len(parsed) > 0:
        # Validate and clean questions
        valid = []
        for i, q in enumerate(parsed):
            if isinstance(q, dict) and "question" in q and "options" in q:
                valid.append({
                    "question": q["question"],
                    "options": q["options"][:4] if isinstance(q["options"], list) else ["A", "B", "C", "D"],
                    "correct_answer": int(q.get("correct_answer", 0)) % 4,
                    "points": int(q.get("points", 10)),
                    "difficulty": q.get("difficulty", difficulty),
                    "topic": q.get("topic", "General"),
                })
            if len(valid) >= num_questions:
                break
        if valid:
            return valid
    return _fallback_generate_assessment(title, num_questions, difficulty, skills)


def _fallback_generate_assessment(title: str, num_questions: int, difficulty: str, skills: str) -> list:
    """Generate fallback assessment questions without AI."""
    import random as _rng

    skill_list = [s.strip() for s in skills.split(",") if s.strip()] if skills else ["Programming", "Logic", "Aptitude"]

    question_bank = [
        {"topic": "Programming", "questions": [
            {"question": "What is the time complexity of binary search?", "options": ["O(n)", "O(log n)", "O(n²)", "O(1)"], "correct_answer": 1},
            {"question": "Which data structure uses FIFO?", "options": ["Stack", "Queue", "Tree", "Graph"], "correct_answer": 1},
            {"question": "What does SQL stand for?", "options": ["Structured Query Language", "Simple Query Language", "Standard Query Logic", "Sequential Query Language"], "correct_answer": 0},
            {"question": "Which sorting algorithm has O(n log n) average case?", "options": ["Bubble Sort", "Selection Sort", "Merge Sort", "Insertion Sort"], "correct_answer": 2},
            {"question": "What is a primary key in a database?", "options": ["Any column", "A unique identifier for rows", "A foreign reference", "An index"], "correct_answer": 1},
            {"question": "Which OOP concept hides internal details?", "options": ["Inheritance", "Polymorphism", "Encapsulation", "Abstraction"], "correct_answer": 2},
            {"question": "What does API stand for?", "options": ["Application Programming Interface", "Advanced Program Integration", "Automated Process Interface", "Application Process Integration"], "correct_answer": 0},
            {"question": "Which protocol is used for web communication?", "options": ["FTP", "SMTP", "HTTP", "SSH"], "correct_answer": 2},
            {"question": "What is recursion?", "options": ["A loop construct", "A function calling itself", "A data type", "An error type"], "correct_answer": 1},
            {"question": "What is the space complexity of a hash table?", "options": ["O(1)", "O(n)", "O(log n)", "O(n²)"], "correct_answer": 1},
        ]},
        {"topic": "Logic", "questions": [
            {"question": "If all roses are flowers and some flowers fade quickly, which is true?", "options": ["All roses fade quickly", "Some roses may fade quickly", "No roses fade", "Roses never fade"], "correct_answer": 1},
            {"question": "Complete the pattern: 2, 6, 12, 20, ?", "options": ["28", "30", "32", "24"], "correct_answer": 1},
            {"question": "If A > B and B > C, then?", "options": ["A < C", "A > C", "A = C", "Cannot determine"], "correct_answer": 1},
            {"question": "What is the next in: 1, 1, 2, 3, 5, ?", "options": ["7", "8", "6", "9"], "correct_answer": 1},
            {"question": "A clock shows 3:15. What is the angle between hands?", "options": ["7.5°", "0°", "15°", "22.5°"], "correct_answer": 0},
        ]},
        {"topic": "Aptitude", "questions": [
            {"question": "A train 150m long passes a pole in 15s. What is its speed?", "options": ["36 km/h", "10 km/h", "54 km/h", "72 km/h"], "correct_answer": 0},
            {"question": "What is 15% of 200?", "options": ["25", "30", "35", "20"], "correct_answer": 1},
            {"question": "If a shirt costs ₹500 after 20% discount, original price?", "options": ["₹600", "₹625", "₹550", "₹700"], "correct_answer": 1},
            {"question": "Ratio of 2:3 means?", "options": ["2 out of 3", "2 parts to 3 parts", "2 minus 3", "2 times 3"], "correct_answer": 1},
            {"question": "Simple interest on ₹1000 at 10% for 2 years?", "options": ["₹100", "₹200", "₹150", "₹250"], "correct_answer": 1},
        ]},
    ]

    # Collect and shuffle questions
    all_q = []
    for bank in question_bank:
        for q in bank["questions"]:
            q_copy = dict(q)
            q_copy["topic"] = bank["topic"]
            q_copy["points"] = 10
            q_copy["difficulty"] = difficulty
            all_q.append(q_copy)

    _rng.shuffle(all_q)
    return all_q[:num_questions]