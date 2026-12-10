"""
GetMe.ai — All API Routes
30+ endpoints covering auth, campaigns, blocks, applications, assessments, interviews, students, analytics, admin
"""
import datetime
import random
import math
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Request, Query, UploadFile, File
from sqlalchemy.orm import Session
from sqlalchemy import func, desc

from app.database import get_db
from app.auth import (
    hash_password, verify_password, create_access_token,
    get_current_user, require_role
)
from app.models import (
    User, UserRole, Institution, Department, StudentProfile,
    Campaign, CampaignStatus, BlockType, BlockInstance,
    Application, ApplicationStatus, BlockScore,
    Assessment, AssessmentSubmission,
    InterviewSlot, InterviewBooking,
    Notification, NotificationType, AuditLog, Feedback, Company
)
from app.schemas import *
from app.ai_service import (
    ai_resume_score, ai_recommend_roles, ai_predict_placement,
    ai_skill_gap, ai_analyze_resume,
    ai_detailed_resume_analysis, ai_explainable_prediction, ai_enhanced_recommend_roles,
    ai_generate_jd, ai_candidate_insights, ai_generate_assessment,
)

router = APIRouter()


# ============================================================
#  HELPERS
# ============================================================
def _audit(db: Session, user_id: int, action: str, detail: str = "", ip: str = ""):
    db.add(AuditLog(user_id=user_id, action=action, detail=detail, ip_address=ip))
    db.commit()


def _notify(db: Session, user_id: int, title: str, message: str = "", link: str = None, ntype=NotificationType.info):
    db.add(Notification(user_id=user_id, title=title, message=message, link=link, notif_type=ntype))
    db.commit()


def _compute_blended(ai_score: float, manual_score: float, alpha: float) -> float:
    return round(alpha * ai_score + (1 - alpha) * manual_score, 2)


def _compute_final_score(application: Application, db: Session) -> float:
    blocks = db.query(BlockInstance).filter(
        BlockInstance.campaign_id == application.campaign_id,
        BlockInstance.is_active == True,
    ).order_by(BlockInstance.sort_order).all()
    total = 0.0
    for blk in blocks:
        bs = db.query(BlockScore).filter(
            BlockScore.application_id == application.id,
            BlockScore.block_instance_id == blk.id,
        ).first()
        if bs:
            total += bs.blended_score * (blk.weight_percentage / 100.0)
    return round(total, 2)


# AI scoring — delegated to app.ai_service (OpenRouter-powered)
_ai_resume_score = ai_resume_score
_ai_recommend_roles = ai_recommend_roles
_ai_predict_placement = ai_predict_placement


# ============================================================
#  AUTH
# ============================================================

@router.post("/api/auth/register", response_model=Token)
def register(data: UserRegister, db: Session = Depends(get_db)):
    if data.role == UserRole.admin:
        raise HTTPException(400, "Admin accounts cannot be created via registration")
    # Recruiters must pick an admin-approved company
    if data.role == UserRole.recruiter:
        if not data.company_name or not data.company_name.strip():
            raise HTTPException(400, "Recruiters must select a company")
        company = db.query(Company).filter(Company.name == data.company_name.strip()).first()
        if not company:
            raise HTTPException(400, f"Company '{data.company_name}' is not registered. Contact admin to add it.")
    if db.query(User).filter(User.email == data.email).first():
        raise HTTPException(400, "Email already registered")
    user = User(
        email=data.email,
        hashed_password=hash_password(data.password),
        full_name=data.full_name,
        role=data.role,
        institution_id=data.institution_id,
        company_name=data.company_name.strip() if data.company_name else None,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    # Create student profile if role is student
    if user.role == UserRole.student:
        profile = StudentProfile(
            user_id=user.id,
            branch=data.branch or "",
            degree=data.degree or "B.Tech",
        )
        db.add(profile)
        db.commit()
    _audit(db, user.id, "register", f"New {user.role.value} registered")
    _notify(db, user.id, "Welcome to GetMe.ai!", f"Hello {user.full_name}, your account is ready.")
    token = create_access_token({"sub": str(user.id), "role": user.role.value})
    return {"access_token": token, "token_type": "bearer", "user": user}


@router.post("/api/auth/login", response_model=Token)
def login(data: UserLogin, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == data.email).first()
    if not user or not verify_password(data.password, user.hashed_password):
        raise HTTPException(401, "Invalid credentials")
    if not user.is_active:
        raise HTTPException(403, "Account is disabled")
    _audit(db, user.id, "login", "User logged in")
    token = create_access_token({"sub": str(user.id), "role": user.role.value})
    return {"access_token": token, "token_type": "bearer", "user": user}


@router.get("/api/auth/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user


@router.put("/api/auth/me", response_model=UserOut)
def update_me(data: UserUpdate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if data.full_name is not None:
        current_user.full_name = data.full_name
    if data.avatar_url is not None:
        current_user.avatar_url = data.avatar_url
    if data.institution_id is not None:
        current_user.institution_id = data.institution_id
    db.commit()
    db.refresh(current_user)
    return current_user


# ============================================================
#  INSTITUTIONS
# ============================================================

@router.get("/api/institutions", response_model=List[InstitutionOut])
def list_institutions(db: Session = Depends(get_db)):
    return db.query(Institution).all()


# ============================================================
#  CAMPAIGNS
# ============================================================

@router.get("/api/campaigns", response_model=List[CampaignOut])
def list_campaigns(
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    q = db.query(Campaign)
    if current_user.role == UserRole.recruiter:
        q = q.filter(Campaign.created_by == current_user.id)
    elif current_user.role in (UserRole.student, UserRole.tpo):
        q = q.filter(Campaign.status.in_([CampaignStatus.published, CampaignStatus.active, CampaignStatus.completed]))
    if status:
        q = q.filter(Campaign.status == status)
    campaigns = q.order_by(desc(Campaign.created_at)).all()
    # Enrich with counts
    result = []
    for c in campaigns:
        out = CampaignOut.model_validate(c)
        out.application_count = db.query(Application).filter(Application.campaign_id == c.id).count()
        out.block_count = db.query(BlockInstance).filter(BlockInstance.campaign_id == c.id, BlockInstance.is_active == True).count()
        result.append(out)
    return result


@router.post("/api/campaigns", response_model=CampaignOut)
def create_campaign(
    data: CampaignCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.recruiter, UserRole.admin)),
):
    c = Campaign(
        created_by=current_user.id,
        institution_id=data.institution_id or current_user.institution_id,
        company_name=data.company_name,
        role_title=data.role_title,
        jd_text=data.jd_text,
        package_lpa=data.package_lpa,
        min_cgpa=data.min_cgpa,
        preferred_branches=data.preferred_branches,
        required_skills=data.required_skills,
        max_applications=data.max_applications,
    )
    if data.drive_date:
        try:
            c.drive_date = datetime.datetime.fromisoformat(data.drive_date)
        except Exception:
            pass
    db.add(c)
    db.commit()
    db.refresh(c)
    _audit(db, current_user.id, "campaign_create", f"Campaign #{c.id} created")
    out = CampaignOut.model_validate(c)
    out.application_count = 0
    out.block_count = 0
    return out


@router.get("/api/campaigns/{campaign_id}", response_model=CampaignOut)
def get_campaign(campaign_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    c = db.query(Campaign).filter(Campaign.id == campaign_id).first()
    if not c:
        raise HTTPException(404, "Campaign not found")
    out = CampaignOut.model_validate(c)
    out.application_count = db.query(Application).filter(Application.campaign_id == c.id).count()
    out.block_count = db.query(BlockInstance).filter(BlockInstance.campaign_id == c.id, BlockInstance.is_active == True).count()
    return out


@router.put("/api/campaigns/{campaign_id}", response_model=CampaignOut)
def update_campaign(
    campaign_id: int,
    data: CampaignUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.recruiter, UserRole.admin)),
):
    c = db.query(Campaign).filter(Campaign.id == campaign_id).first()
    if not c:
        raise HTTPException(404, "Campaign not found")
    if current_user.role == UserRole.recruiter and c.created_by != current_user.id:
        raise HTTPException(403, "Not your campaign")
    for field, val in data.model_dump(exclude_unset=True).items():
        if field == "drive_date" and val:
            try:
                val = datetime.datetime.fromisoformat(val)
            except Exception:
                continue
        setattr(c, field, val)
    db.commit()
    db.refresh(c)
    _audit(db, current_user.id, "campaign_update", f"Campaign #{c.id} updated")
    out = CampaignOut.model_validate(c)
    out.application_count = db.query(Application).filter(Application.campaign_id == c.id).count()
    out.block_count = db.query(BlockInstance).filter(BlockInstance.campaign_id == c.id, BlockInstance.is_active == True).count()
    return out


@router.delete("/api/campaigns/{campaign_id}")
def delete_campaign(
    campaign_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.recruiter, UserRole.admin)),
):
    c = db.query(Campaign).filter(Campaign.id == campaign_id).first()
    if not c:
        raise HTTPException(404, "Campaign not found")
    if current_user.role == UserRole.recruiter and c.created_by != current_user.id:
        raise HTTPException(403, "Not your campaign")
    db.delete(c)
    db.commit()
    _audit(db, current_user.id, "campaign_delete", f"Campaign #{campaign_id} deleted")
    return {"ok": True}


# ============================================================
#  BLOCK TYPES
# ============================================================

@router.get("/api/block-types", response_model=List[BlockTypeOut])
def list_block_types(db: Session = Depends(get_db)):
    return db.query(BlockType).all()


# ============================================================
#  BLOCK INSTANCES (Pipeline Builder)
# ============================================================

@router.get("/api/campaigns/{campaign_id}/blocks", response_model=List[BlockInstanceOut])
def list_blocks(campaign_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return db.query(BlockInstance).filter(
        BlockInstance.campaign_id == campaign_id
    ).order_by(BlockInstance.sort_order).all()


@router.post("/api/campaigns/{campaign_id}/blocks", response_model=BlockInstanceOut)
def add_block(
    campaign_id: int,
    data: BlockInstanceCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.recruiter, UserRole.admin)),
):
    c = db.query(Campaign).filter(Campaign.id == campaign_id).first()
    if not c:
        raise HTTPException(404, "Campaign not found")
    existing = db.query(BlockInstance).filter(BlockInstance.campaign_id == campaign_id).count()
    bi = BlockInstance(
        campaign_id=campaign_id,
        block_type_slug=data.block_type_slug,
        display_name=data.display_name,
        sort_order=data.sort_order if data.sort_order else existing,
        weight_percentage=data.weight_percentage,
        threshold=data.threshold,
        is_eliminatory=data.is_eliminatory,
        ai_enabled=data.ai_enabled,
        ai_weight_ratio=data.ai_weight_ratio,
        duration_minutes=data.duration_minutes,
        question_count=data.question_count,
        difficulty=data.difficulty,
        config_json=data.config_json,
    )
    db.add(bi)
    db.commit()
    db.refresh(bi)
    return bi


@router.put("/api/blocks/{block_id}", response_model=BlockInstanceOut)
def update_block(
    block_id: int,
    data: BlockInstanceUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.recruiter, UserRole.admin)),
):
    bi = db.query(BlockInstance).filter(BlockInstance.id == block_id).first()
    if not bi:
        raise HTTPException(404, "Block not found")
    for field, val in data.model_dump(exclude_unset=True).items():
        setattr(bi, field, val)
    db.commit()
    db.refresh(bi)
    return bi


@router.delete("/api/blocks/{block_id}")
def delete_block(
    block_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.recruiter, UserRole.admin)),
):
    bi = db.query(BlockInstance).filter(BlockInstance.id == block_id).first()
    if not bi:
        raise HTTPException(404, "Block not found")
    db.delete(bi)
    db.commit()
    return {"ok": True}


@router.post("/api/campaigns/{campaign_id}/blocks/reorder")
def reorder_blocks(
    campaign_id: int,
    data: BlockReorder,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.recruiter, UserRole.admin)),
):
    for idx, block_id in enumerate(data.block_ids):
        bi = db.query(BlockInstance).filter(BlockInstance.id == block_id, BlockInstance.campaign_id == campaign_id).first()
        if bi:
            bi.sort_order = idx
    db.commit()
    return {"ok": True, "order": data.block_ids}


# Pipeline Presets
PRESETS = {
    "tech_hiring": [
        {"slug": "resume_screening", "name": "Resume Screening", "weight": 15, "elim": True, "ai": True},
        {"slug": "aptitude_mcq", "name": "Aptitude MCQ", "weight": 15, "elim": True, "ai": True},
        {"slug": "coding_challenge", "name": "Coding Challenge", "weight": 30, "elim": True, "ai": True},
        {"slug": "technical_interview", "name": "Technical Interview", "weight": 25, "elim": False, "ai": False},
        {"slug": "hr_interview", "name": "HR Interview", "weight": 15, "elim": False, "ai": False},
    ],
    "mass_recruitment": [
        {"slug": "resume_screening", "name": "Resume Screening", "weight": 20, "elim": True, "ai": True},
        {"slug": "aptitude_mcq", "name": "Aptitude Assessment", "weight": 30, "elim": True, "ai": True},
        {"slug": "group_discussion", "name": "Group Discussion", "weight": 20, "elim": False, "ai": False},
        {"slug": "hr_interview", "name": "HR Interview", "weight": 30, "elim": False, "ai": False},
    ],
    "internship": [
        {"slug": "resume_screening", "name": "Resume Screening", "weight": 30, "elim": True, "ai": True},
        {"slug": "coding_challenge", "name": "Coding Task", "weight": 40, "elim": False, "ai": True},
        {"slug": "technical_interview", "name": "Technical Interview", "weight": 30, "elim": False, "ai": False},
    ],
    "consulting": [
        {"slug": "resume_screening", "name": "Resume Screening", "weight": 15, "elim": True, "ai": True},
        {"slug": "aptitude_mcq", "name": "Case Study MCQ", "weight": 20, "elim": True, "ai": True},
        {"slug": "group_discussion", "name": "Group Discussion", "weight": 25, "elim": False, "ai": False},
        {"slug": "hr_interview", "name": "Partner Interview", "weight": 40, "elim": False, "ai": False},
    ],
    "design_creative": [
        {"slug": "portfolio_review", "name": "Portfolio Review", "weight": 35, "elim": True, "ai": True},
        {"slug": "psychometric_test", "name": "Psychometric Test", "weight": 15, "elim": False, "ai": True},
        {"slug": "technical_interview", "name": "Design Interview", "weight": 30, "elim": False, "ai": False},
        {"slug": "hr_interview", "name": "HR Interview", "weight": 20, "elim": False, "ai": False},
    ],
    "government_psu": [
        {"slug": "aptitude_mcq", "name": "Written Exam", "weight": 35, "elim": True, "ai": True},
        {"slug": "technical_interview", "name": "Technical Viva", "weight": 25, "elim": False, "ai": False},
        {"slug": "psychometric_test", "name": "Psychometric Test", "weight": 15, "elim": False, "ai": True},
        {"slug": "hr_interview", "name": "Panel Interview", "weight": 25, "elim": False, "ai": False},
    ],
}


@router.post("/api/campaigns/{campaign_id}/blocks/preset", response_model=List[BlockInstanceOut])
def apply_preset(
    campaign_id: int,
    data: PresetApply,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.recruiter, UserRole.admin)),
):
    c = db.query(Campaign).filter(Campaign.id == campaign_id).first()
    if not c:
        raise HTTPException(404, "Campaign not found")
    if data.preset_name not in PRESETS:
        raise HTTPException(400, f"Unknown preset. Available: {list(PRESETS.keys())}")
    # Clear existing blocks
    db.query(BlockInstance).filter(BlockInstance.campaign_id == campaign_id).delete()
    db.commit()
    # Create new blocks from preset
    preset = PRESETS[data.preset_name]
    created = []
    for idx, bp in enumerate(preset):
        bi = BlockInstance(
            campaign_id=campaign_id,
            block_type_slug=bp["slug"],
            display_name=bp["name"],
            sort_order=idx,
            weight_percentage=bp["weight"],
            is_eliminatory=bp["elim"],
            ai_enabled=bp["ai"],
            ai_weight_ratio=0.7 if bp["ai"] else 0.0,
        )
        db.add(bi)
        db.commit()
        db.refresh(bi)
        created.append(bi)
    return created


@router.get("/api/presets")
def list_presets():
    return {k: [{"slug": b["slug"], "name": b["name"], "weight": b["weight"]} for b in v] for k, v in PRESETS.items()}


# ============================================================
#  APPLICATIONS
# ============================================================

@router.post("/api/campaigns/{campaign_id}/apply", response_model=ApplicationOut)
def apply_to_campaign(
    campaign_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.student)),
):
    c = db.query(Campaign).filter(Campaign.id == campaign_id).first()
    if not c:
        raise HTTPException(404, "Campaign not found")
    if c.status not in (CampaignStatus.published, CampaignStatus.active):
        raise HTTPException(400, "Campaign is not open for applications")
    existing = db.query(Application).filter(
        Application.campaign_id == campaign_id,
        Application.user_id == current_user.id,
    ).first()
    if existing:
        raise HTTPException(400, "Already applied")
    # Check eligibility
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    if c.min_cgpa > 0 and profile and profile.cgpa < c.min_cgpa:
        raise HTTPException(400, f"Minimum CGPA required: {c.min_cgpa}")
    app = Application(campaign_id=campaign_id, user_id=current_user.id)
    db.add(app)
    db.commit()
    db.refresh(app)
    # Auto-score resume block if exists
    blocks = db.query(BlockInstance).filter(
        BlockInstance.campaign_id == campaign_id,
        BlockInstance.block_type_slug == "resume_screening",
        BlockInstance.is_active == True,
    ).all()
    for blk in blocks:
        resume_text = profile.resume_text if profile else ""
        ai_score = _ai_resume_score(resume_text, c.jd_text)
        bs = BlockScore(
            application_id=app.id,
            block_instance_id=blk.id,
            ai_score=ai_score,
            manual_score=0,
            blended_score=ai_score,
        )
        db.add(bs)
    db.commit()
    _audit(db, current_user.id, "apply", f"Applied to campaign #{campaign_id}")
    _notify(db, current_user.id, "Application Submitted", f"You applied to {c.company_name} — {c.role_title}")
    out = ApplicationOut.model_validate(app)
    out.student_name = current_user.full_name
    out.student_email = current_user.email
    if profile:
        out.student_branch = profile.branch
        out.student_cgpa = profile.cgpa
    return out


@router.get("/api/campaigns/{campaign_id}/applications", response_model=List[ApplicationOut])
def list_applications(
    campaign_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    apps = db.query(Application).filter(Application.campaign_id == campaign_id).order_by(desc(Application.final_score)).all()
    results = []
    for a in apps:
        out = ApplicationOut.model_validate(a)
        user = db.query(User).filter(User.id == a.user_id).first()
        prof = db.query(StudentProfile).filter(StudentProfile.user_id == a.user_id).first()
        if user:
            out.student_name = user.full_name
            out.student_email = user.email
        if prof:
            out.student_branch = prof.branch
            out.student_cgpa = prof.cgpa
        results.append(out)
    return results


@router.get("/api/my-applications")
def my_applications(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    apps = db.query(Application).filter(Application.user_id == current_user.id).order_by(desc(Application.submitted_at)).all()
    results = []
    for a in apps:
        out = ApplicationOut.model_validate(a)
        out.student_name = current_user.full_name
        out.student_email = current_user.email
        # Include campaign details
        campaign = db.query(Campaign).filter(Campaign.id == a.campaign_id).first()
        if campaign:
            out.campaign_company_name = campaign.company_name
            out.campaign_role_title = campaign.role_title
            out.campaign_status = campaign.status.value if campaign.status else ""
            out.campaign_package_lpa = campaign.package_lpa
        results.append(out)
    return results


@router.post("/api/applications/{app_id}/score", response_model=BlockScoreOut)
def score_application(
    app_id: int,
    data: ScoreUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.recruiter, UserRole.tpo, UserRole.admin)),
):
    app = db.query(Application).filter(Application.id == app_id).first()
    if not app:
        raise HTTPException(404, "Application not found")
    bi = db.query(BlockInstance).filter(BlockInstance.id == data.block_instance_id).first()
    if not bi:
        raise HTTPException(404, "Block not found")
    # Upsert
    bs = db.query(BlockScore).filter(
        BlockScore.application_id == app_id,
        BlockScore.block_instance_id == data.block_instance_id,
    ).first()
    alpha = bi.ai_weight_ratio if bi.ai_enabled else 0.0
    blended = _compute_blended(data.ai_score, data.manual_score, alpha)
    if bs:
        bs.ai_score = data.ai_score
        bs.manual_score = data.manual_score
        bs.blended_score = blended
        bs.feedback = data.feedback
    else:
        bs = BlockScore(
            application_id=app_id,
            block_instance_id=data.block_instance_id,
            ai_score=data.ai_score,
            manual_score=data.manual_score,
            blended_score=blended,
            feedback=data.feedback,
        )
        db.add(bs)
    # Check eliminatory
    if bi.is_eliminatory and blended < bi.threshold:
        app.is_eliminated = True
        app.status = ApplicationStatus.rejected
    # Recompute final score
    db.commit()
    app.final_score = _compute_final_score(app, db)
    db.commit()
    db.refresh(bs)
    return bs


@router.get("/api/applications/{app_id}/scores", response_model=List[BlockScoreOut])
def get_application_scores(
    app_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return db.query(BlockScore).filter(BlockScore.application_id == app_id).all()


@router.put("/api/applications/{app_id}/status")
def update_application_status(
    app_id: int,
    new_status: str = Query(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.recruiter, UserRole.tpo, UserRole.admin)),
):
    app = db.query(Application).filter(Application.id == app_id).first()
    if not app:
        raise HTTPException(404, "Application not found")
    try:
        app.status = ApplicationStatus(new_status)
    except ValueError:
        raise HTTPException(400, f"Invalid status: {new_status}")
    db.commit()
    _notify(db, app.user_id, "Application Status Updated", f"Your application status is now: {new_status}")
    return {"ok": True, "status": new_status}


# ============================================================
#  LEADERBOARD
# ============================================================

@router.get("/api/campaigns/{campaign_id}/leaderboard", response_model=List[LeaderboardEntry])
def campaign_leaderboard(
    campaign_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    apps = db.query(Application).filter(
        Application.campaign_id == campaign_id
    ).order_by(desc(Application.final_score)).all()
    entries = []
    for rank_idx, a in enumerate(apps, 1):
        user = db.query(User).filter(User.id == a.user_id).first()
        prof = db.query(StudentProfile).filter(StudentProfile.user_id == a.user_id).first()
        scores = db.query(BlockScore).filter(BlockScore.application_id == a.id).all()
        entries.append(LeaderboardEntry(
            rank=rank_idx,
            user_id=a.user_id,
            student_name=user.full_name if user else "Unknown",
            branch=prof.branch if prof else "",
            cgpa=prof.cgpa if prof else 0.0,
            final_score=a.final_score,
            status=a.status.value,
            block_scores=[BlockScoreOut.model_validate(s) for s in scores],
        ))
    return entries


# ============================================================
#  RECRUITER — JD GENERATION, CANDIDATE SCORING, FEEDBACK,
#  ANALYTICS, BULK SELECTION
# ============================================================

@router.post("/api/recruiter/generate-jd")
def recruiter_generate_jd(
    data: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.recruiter, UserRole.admin)),
):
    """AI-powered Job Description generator."""
    role_title = data.get("role_title", "Software Developer")
    company_name = data.get("company_name", "Company")
    skills = data.get("skills", "")
    package = data.get("package", "")
    extra = data.get("extra_notes", "")
    result = ai_generate_jd(role_title, company_name, skills, package, extra)
    return result


@router.get("/api/recruiter/campaigns/{campaign_id}/candidate-scores")
def recruiter_candidate_scores(
    campaign_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.recruiter, UserRole.tpo, UserRole.admin)),
):
    """Get all candidates with their complete AI scoring breakdown."""
    campaign = db.query(Campaign).filter(Campaign.id == campaign_id).first()
    if not campaign:
        raise HTTPException(404, "Campaign not found")
    apps = db.query(Application).filter(
        Application.campaign_id == campaign_id
    ).order_by(desc(Application.final_score)).all()
    blocks = db.query(BlockInstance).filter(
        BlockInstance.campaign_id == campaign_id, BlockInstance.is_active == True
    ).order_by(BlockInstance.sort_order).all()

    candidates = []
    for rank_idx, a in enumerate(apps, 1):
        user = db.query(User).filter(User.id == a.user_id).first()
        prof = db.query(StudentProfile).filter(StudentProfile.user_id == a.user_id).first()
        scores = db.query(BlockScore).filter(BlockScore.application_id == a.id).all()
        score_map = {}
        for s in scores:
            bi = db.query(BlockInstance).filter(BlockInstance.id == s.block_instance_id).first()
            score_map[s.block_instance_id] = {
                "block_id": s.block_instance_id,
                "block_name": bi.display_name if bi else "Unknown",
                "ai_score": s.ai_score,
                "manual_score": s.manual_score,
                "blended_score": s.blended_score,
                "feedback": s.feedback,
            }
        candidates.append({
            "rank": rank_idx,
            "application_id": a.id,
            "user_id": a.user_id,
            "name": user.full_name if user else "Unknown",
            "email": user.email if user else "",
            "branch": prof.branch if prof else "",
            "cgpa": prof.cgpa if prof else 0,
            "skills": prof.skills if prof else "",
            "final_score": a.final_score,
            "status": a.status.value,
            "is_eliminated": a.is_eliminated,
            "block_scores": score_map,
        })

    # Generate AI insights for top candidates
    insights = ai_candidate_insights(candidates[:20], campaign.jd_text or "")
    insight_map = {i["user_id"]: i for i in insights if isinstance(i, dict)}
    for c in candidates:
        ins = insight_map.get(c["user_id"], {})
        c["ai_insight"] = ins.get("insight", "")
        c["fit_label"] = ins.get("fit_label", "Needs Review")

    return {
        "campaign_id": campaign_id,
        "campaign_name": f"{campaign.company_name} — {campaign.role_title}",
        "total_candidates": len(candidates),
        "blocks": [{"id": b.id, "name": b.display_name, "weight": b.weight_percentage} for b in blocks],
        "candidates": candidates,
    }


@router.post("/api/recruiter/interview-feedback")
def recruiter_interview_feedback(
    data: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.recruiter, UserRole.tpo, UserRole.admin)),
):
    """Submit structured interview feedback for a candidate."""
    app_id = data.get("application_id")
    block_instance_id = data.get("block_instance_id")
    if not app_id:
        raise HTTPException(400, "application_id required")

    app = db.query(Application).filter(Application.id == app_id).first()
    if not app:
        raise HTTPException(404, "Application not found")

    # Build structured feedback
    feedback_obj = {
        "communication": data.get("communication", 0),
        "technical": data.get("technical", 0),
        "problem_solving": data.get("problem_solving", 0),
        "cultural_fit": data.get("cultural_fit", 0),
        "overall_impression": data.get("overall_impression", ""),
        "strengths": data.get("strengths", ""),
        "weaknesses": data.get("weaknesses", ""),
        "recommendation": data.get("recommendation", "neutral"),
        "notes": data.get("notes", ""),
        "interviewer_id": current_user.id,
        "interviewer_name": current_user.full_name,
    }
    import json
    feedback_str = json.dumps(feedback_obj)

    manual_score = round(
        (feedback_obj["communication"] + feedback_obj["technical"] +
         feedback_obj["problem_solving"] + feedback_obj["cultural_fit"]) / 4, 2
    )

    if block_instance_id:
        bi = db.query(BlockInstance).filter(BlockInstance.id == block_instance_id).first()
        alpha = bi.ai_weight_ratio if bi and bi.ai_enabled else 0.0
        bs = db.query(BlockScore).filter(
            BlockScore.application_id == app_id,
            BlockScore.block_instance_id == block_instance_id,
        ).first()
        blended = _compute_blended(bs.ai_score if bs else 0, manual_score, alpha)
        if bs:
            bs.manual_score = manual_score
            bs.blended_score = blended
            bs.feedback = feedback_str
        else:
            bs = BlockScore(
                application_id=app_id,
                block_instance_id=block_instance_id,
                ai_score=0,
                manual_score=manual_score,
                blended_score=blended,
                feedback=feedback_str,
            )
            db.add(bs)
        db.commit()
        app.final_score = _compute_final_score(app, db)
        db.commit()

    _notify(db, app.user_id, "Interview Feedback Received",
            f"Feedback submitted for your application by {current_user.full_name}")
    return {"ok": True, "manual_score": manual_score, "feedback": feedback_obj}


@router.get("/api/recruiter/analytics")
def recruiter_analytics(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.recruiter, UserRole.tpo, UserRole.admin)),
):
    """Recruiter-specific analytics across their campaigns."""
    if current_user.role == UserRole.recruiter:
        campaigns = db.query(Campaign).filter(Campaign.created_by == current_user.id).all()
    else:
        campaigns = db.query(Campaign).all()
    campaign_ids = [c.id for c in campaigns]

    total_apps = db.query(Application).filter(Application.campaign_id.in_(campaign_ids)).count() if campaign_ids else 0
    selected = db.query(Application).filter(
        Application.campaign_id.in_(campaign_ids),
        Application.status == ApplicationStatus.selected,
    ).count() if campaign_ids else 0
    rejected = db.query(Application).filter(
        Application.campaign_id.in_(campaign_ids),
        Application.status == ApplicationStatus.rejected,
    ).count() if campaign_ids else 0
    shortlisted = db.query(Application).filter(
        Application.campaign_id.in_(campaign_ids),
        Application.status == ApplicationStatus.shortlisted,
    ).count() if campaign_ids else 0

    # Pipeline funnel data
    status_funnel = {}
    for s in ApplicationStatus:
        cnt = db.query(Application).filter(
            Application.campaign_id.in_(campaign_ids),
            Application.status == s,
        ).count() if campaign_ids else 0
        status_funnel[s.value] = cnt

    # Per-campaign stats
    campaign_stats = []
    for c in campaigns:
        apps = db.query(Application).filter(Application.campaign_id == c.id).all()
        scores = [a.final_score for a in apps if a.final_score is not None]
        avg_score = round(sum(scores) / max(len(scores), 1), 2) if scores else 0
        campaign_stats.append({
            "id": c.id,
            "name": f"{c.company_name} — {c.role_title}",
            "status": c.status.value,
            "total_applications": len(apps),
            "avg_score": avg_score,
            "selected": sum(1 for a in apps if a.status == ApplicationStatus.selected),
            "rejected": sum(1 for a in apps if a.status == ApplicationStatus.rejected),
        })

    # Score distribution
    all_apps = db.query(Application).filter(Application.campaign_id.in_(campaign_ids)).all() if campaign_ids else []
    score_buckets = {"0-20": 0, "21-40": 0, "41-60": 0, "61-80": 0, "81-100": 0}
    for a in all_apps:
        s = a.final_score or 0
        if s <= 20: score_buckets["0-20"] += 1
        elif s <= 40: score_buckets["21-40"] += 1
        elif s <= 60: score_buckets["41-60"] += 1
        elif s <= 80: score_buckets["61-80"] += 1
        else: score_buckets["81-100"] += 1

    # Department breakdown
    dept_apps = {}
    for a in all_apps:
        prof = db.query(StudentProfile).filter(StudentProfile.user_id == a.user_id).first()
        br = prof.branch if prof else "Unknown"
        if br not in dept_apps:
            dept_apps[br] = {"total": 0, "selected": 0, "avg_score_sum": 0}
        dept_apps[br]["total"] += 1
        dept_apps[br]["avg_score_sum"] += (a.final_score or 0)
        if a.status == ApplicationStatus.selected:
            dept_apps[br]["selected"] += 1
    department_breakdown = [
        {"department": d, "total": info["total"], "selected": info["selected"],
         "avg_score": round(info["avg_score_sum"] / max(info["total"], 1), 2)}
        for d, info in sorted(dept_apps.items())
    ]

    return {
        "total_campaigns": len(campaigns),
        "total_applications": total_apps,
        "selected": selected,
        "rejected": rejected,
        "shortlisted": shortlisted,
        "selection_rate": round((selected / max(total_apps, 1)) * 100, 1),
        "status_funnel": status_funnel,
        "campaign_stats": campaign_stats,
        "score_distribution": score_buckets,
        "department_breakdown": department_breakdown,
    }


@router.post("/api/recruiter/campaigns/{campaign_id}/bulk-select")
def recruiter_bulk_select(
    campaign_id: int,
    data: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.recruiter, UserRole.tpo, UserRole.admin)),
):
    """Bulk update candidate statuses (select/shortlist/reject)."""
    app_ids = data.get("application_ids", [])
    new_status = data.get("status", "selected")
    if not app_ids:
        raise HTTPException(400, "No application_ids provided")
    try:
        target_status = ApplicationStatus(new_status)
    except ValueError:
        raise HTTPException(400, f"Invalid status: {new_status}")

    updated = 0
    for aid in app_ids:
        app = db.query(Application).filter(
            Application.id == aid, Application.campaign_id == campaign_id
        ).first()
        if app:
            app.status = target_status
            updated += 1
            _notify(db, app.user_id, "Application Status Updated",
                    f"Your application status is now: {new_status}")
    db.commit()
    return {"ok": True, "updated": updated, "status": new_status}


# ============================================================
#  ASSESSMENTS
# ============================================================

@router.post("/api/assessments/ai-generate")
def ai_generate_assessment_endpoint(
    data: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.recruiter, UserRole.tpo, UserRole.admin)),
):
    """AI-powered assessment generation. Provide title + campaign_id and AI creates questions."""
    title = data.get("title", "Assessment")
    campaign_id = data.get("campaign_id")
    num_questions = min(int(data.get("num_questions", 10)), 30)
    difficulty = data.get("difficulty", "medium")
    assessment_type = data.get("assessment_type", "mcq")
    duration_minutes = int(data.get("duration_minutes", 30))
    block_instance_id = data.get("block_instance_id")

    # Get campaign context for better questions
    jd_text = ""
    skills = ""
    if campaign_id:
        campaign = db.query(Campaign).filter(Campaign.id == campaign_id).first()
        if campaign:
            jd_text = campaign.jd_text or ""
            skills = campaign.required_skills or ""

    # Generate questions with AI
    questions = ai_generate_assessment(
        title=title,
        num_questions=num_questions,
        difficulty=difficulty,
        skills=skills or data.get("skills", ""),
        jd_text=jd_text,
        assessment_type=assessment_type,
    )

    # Create the assessment record
    asmt = Assessment(
        campaign_id=campaign_id or 0,
        block_instance_id=block_instance_id,
        created_by=current_user.id,
        title=title,
        description=f"AI-generated {difficulty} assessment • {num_questions} questions • {duration_minutes} min",
        assessment_type=assessment_type,
        duration_minutes=duration_minutes,
        total_points=sum(q.get("points", 10) for q in questions),
        questions_json=questions,
        is_published=data.get("is_published", True),
    )
    db.add(asmt)
    db.commit()
    db.refresh(asmt)

    # Notify students who applied to this campaign
    if campaign_id:
        apps = db.query(Application).filter(Application.campaign_id == campaign_id).all()
        for app in apps:
            _notify(db, app.user_id, "New Assessment Available",
                    f'Assessment "{title}" is now available for you.')

    out = AssessmentOut.model_validate(asmt)
    out.submission_count = 0
    return out


@router.post("/api/assessments", response_model=AssessmentOut)
def create_assessment(
    data: AssessmentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.recruiter, UserRole.tpo, UserRole.admin)),
):
    asmt = Assessment(
        campaign_id=data.campaign_id,
        block_instance_id=data.block_instance_id,
        created_by=current_user.id,
        title=data.title,
        description=data.description,
        assessment_type=data.assessment_type,
        duration_minutes=data.duration_minutes,
        total_points=data.total_points,
        questions_json=data.questions_json,
        is_published=data.is_published,
    )
    db.add(asmt)
    db.commit()
    db.refresh(asmt)
    out = AssessmentOut.model_validate(asmt)
    out.submission_count = 0
    return out


@router.get("/api/campaigns/{campaign_id}/assessments", response_model=List[AssessmentOut])
def list_assessments(
    campaign_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    asmts = db.query(Assessment).filter(Assessment.campaign_id == campaign_id).all()
    result = []
    for a in asmts:
        out = AssessmentOut.model_validate(a)
        out.submission_count = db.query(AssessmentSubmission).filter(AssessmentSubmission.assessment_id == a.id).count()
        result.append(out)
    return result


@router.get("/api/assessments/{assessment_id}", response_model=AssessmentOut)
def get_assessment(assessment_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    a = db.query(Assessment).filter(Assessment.id == assessment_id).first()
    if not a:
        raise HTTPException(404, "Assessment not found")
    out = AssessmentOut.model_validate(a)
    # Strip correct answers if student
    if current_user.role == UserRole.student:
        cleaned = []
        for q in (out.questions_json or []):
            q_copy = dict(q)
            q_copy.pop("correct_answer", None)
            cleaned.append(q_copy)
        out.questions_json = cleaned
    out.submission_count = db.query(AssessmentSubmission).filter(AssessmentSubmission.assessment_id == a.id).count()
    return out


@router.post("/api/assessments/{assessment_id}/submit", response_model=SubmissionOut)
def submit_assessment(
    assessment_id: int,
    data: AssessmentSubmit,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.student)),
):
    a = db.query(Assessment).filter(Assessment.id == assessment_id).first()
    if not a:
        raise HTTPException(404, "Assessment not found")
    # Check if already submitted
    existing = db.query(AssessmentSubmission).filter(
        AssessmentSubmission.assessment_id == assessment_id,
        AssessmentSubmission.user_id == current_user.id,
    ).first()
    if existing:
        raise HTTPException(400, "Already submitted")
    # Auto-grade MCQ
    score = 0
    total = 0
    questions = a.questions_json or []
    for i, q in enumerate(questions):
        pts = q.get("points", 10)
        total += pts
        if i < len(data.answers_json):
            ans = data.answers_json[i]
            selected = ans.get("selected")
            correct = q.get("correct_answer")
            if selected is not None and correct is not None and selected == correct:
                score += pts
    sub = AssessmentSubmission(
        assessment_id=assessment_id,
        user_id=current_user.id,
        answers_json=data.answers_json,
        score=score,
        total_possible=total if total > 0 else a.total_points,
        submitted_at=datetime.utcnow(),
    )
    # Link to application if exists
    application = db.query(Application).filter(
        Application.campaign_id == a.campaign_id,
        Application.user_id == current_user.id,
    ).first()
    if application:
        sub.application_id = application.id
    db.add(sub)
    db.commit()
    db.refresh(sub)
    # Auto-score block if linked
    if a.block_instance_id and application:
        normalized = (score / total * 100) if total > 0 else 0
        bi = db.query(BlockInstance).filter(BlockInstance.id == a.block_instance_id).first()
        alpha = bi.ai_weight_ratio if bi and bi.ai_enabled else 0.5
        bs = db.query(BlockScore).filter(
            BlockScore.application_id == application.id,
            BlockScore.block_instance_id == a.block_instance_id,
        ).first()
        if bs:
            bs.ai_score = normalized
            bs.blended_score = _compute_blended(normalized, bs.manual_score, alpha)
        else:
            db.add(BlockScore(
                application_id=application.id,
                block_instance_id=a.block_instance_id,
                ai_score=normalized,
                blended_score=normalized,
            ))
        db.commit()
        application.final_score = _compute_final_score(application, db)
        db.commit()
    _notify(db, current_user.id, "Assessment Submitted", f"Score: {score}/{total}")
    return sub


@router.get("/api/assessments/{assessment_id}/submissions", response_model=List[SubmissionOut])
def list_submissions(
    assessment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.recruiter, UserRole.tpo, UserRole.admin)),
):
    return db.query(AssessmentSubmission).filter(AssessmentSubmission.assessment_id == assessment_id).all()


# ============================================================
#  INTERVIEWS
# ============================================================

@router.post("/api/interview-slots", response_model=InterviewSlotOut)
def create_slot(
    data: InterviewSlotCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.recruiter, UserRole.admin)),
):
    slot = InterviewSlot(
        campaign_id=data.campaign_id,
        created_by=current_user.id,
        slot_date=data.slot_date,
        start_time=data.start_time,
        end_time=data.end_time,
        venue=data.venue,
        max_candidates=data.max_candidates,
    )
    db.add(slot)
    db.commit()
    db.refresh(slot)
    return slot


@router.get("/api/campaigns/{campaign_id}/interview-slots", response_model=List[InterviewSlotOut])
def list_slots(
    campaign_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    slots = db.query(InterviewSlot).filter(InterviewSlot.campaign_id == campaign_id).all()
    result = []
    for s in slots:
        out = InterviewSlotOut.model_validate(s)
        bkgs = db.query(InterviewBooking).filter(InterviewBooking.slot_id == s.id).all()
        out.bookings = [
            {
                "id": b.id,
                "user_id": b.user_id,
                "status": b.status,
                "student_name": db.query(User).filter(User.id == b.user_id).first().full_name if db.query(User).filter(User.id == b.user_id).first() else "Unknown",
            }
            for b in bkgs
        ]
        result.append(out)
    return result


@router.post("/api/interview-slots/{slot_id}/book")
def book_slot(
    slot_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.student)),
):
    slot = db.query(InterviewSlot).filter(InterviewSlot.id == slot_id).first()
    if not slot:
        raise HTTPException(404, "Slot not found")
    if slot.booked_count >= slot.max_candidates:
        raise HTTPException(400, "Slot is full")
    existing = db.query(InterviewBooking).filter(
        InterviewBooking.slot_id == slot_id,
        InterviewBooking.user_id == current_user.id,
    ).first()
    if existing:
        raise HTTPException(400, "Already booked")
    booking = InterviewBooking(slot_id=slot_id, user_id=current_user.id)
    # Link application
    app = db.query(Application).filter(
        Application.campaign_id == slot.campaign_id,
        Application.user_id == current_user.id,
    ).first()
    if app:
        booking.application_id = app.id
    db.add(booking)
    slot.booked_count += 1
    if slot.booked_count >= slot.max_candidates:
        slot.status = "full"
    db.commit()
    _notify(db, current_user.id, "Interview Booked", f"Date: {slot.slot_date} at {slot.start_time}")
    return {"ok": True, "booking_id": booking.id}


@router.delete("/api/interview-bookings/{booking_id}")
def cancel_booking(
    booking_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    booking = db.query(InterviewBooking).filter(InterviewBooking.id == booking_id).first()
    if not booking:
        raise HTTPException(404, "Booking not found")
    if booking.user_id != current_user.id and current_user.role not in (UserRole.admin, UserRole.recruiter):
        raise HTTPException(403, "Not your booking")
    slot = db.query(InterviewSlot).filter(InterviewSlot.id == booking.slot_id).first()
    if slot:
        slot.booked_count = max(0, slot.booked_count - 1)
        if slot.status == "full":
            slot.status = "available"
    db.delete(booking)
    db.commit()
    return {"ok": True}


# ============================================================
#  STUDENT PROFILE
# ============================================================

@router.get("/api/student/profile", response_model=StudentProfileOut)
def get_student_profile(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    if not profile:
        profile = StudentProfile(user_id=current_user.id)
        db.add(profile)
        db.commit()
        db.refresh(profile)
    return profile


@router.put("/api/student/profile", response_model=StudentProfileOut)
def update_student_profile(
    data: StudentProfileUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    if not profile:
        profile = StudentProfile(user_id=current_user.id)
        db.add(profile)
        db.commit()
        db.refresh(profile)
    for field, val in data.model_dump(exclude_unset=True).items():
        setattr(profile, field, val)
    db.commit()
    db.refresh(profile)
    return profile


@router.get("/api/student/recommendations")
def get_recommendations(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    skills = profile.skills if profile else ""
    branch = profile.branch if profile else ""
    cgpa = profile.cgpa if profile else 0
    roles = ai_enhanced_recommend_roles(skills, branch, cgpa)
    # Compute skill gaps — suggest skills the student doesn't have but are in demand
    student_skills = set(s.strip().lower() for s in skills.split(",") if s.strip()) if skills else set()
    all_demand_skills = {"python", "javascript", "react", "java", "sql", "machine learning", "docker", "aws", "kubernetes", "node", "typescript", "c++", "git", "figma", "html", "css", "tensorflow", "spring", "mongodb", "postgresql"}
    skill_gaps = sorted(list(all_demand_skills - student_skills))[:8]
    return {"recommended_roles": roles, "skill_gaps": skill_gaps}


@router.get("/api/student/prediction")
def get_prediction(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    return ai_explainable_prediction(profile)


@router.get("/api/student/resume-analysis")
def get_resume_analysis(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Detailed resume analysis with section scores, ATS compatibility, and improvement tips."""
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    if not profile or not profile.resume_text:
        raise HTTPException(400, "No resume found. Upload a PDF resume first from your Profile page.")
    return ai_detailed_resume_analysis(profile.resume_text)


@router.post("/api/student/resume-upload")
async def upload_resume(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.student)),
):
    """Upload a PDF resume — extracts text, runs AI analysis, updates profile."""
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(400, "Only PDF files are accepted")
    if file.size and file.size > 5 * 1024 * 1024:
        raise HTTPException(400, "File too large — max 5 MB")
    contents = await file.read()
    # Extract text with pdfplumber
    try:
        import pdfplumber, io
        text_parts = []
        with pdfplumber.open(io.BytesIO(contents)) as pdf:
            for page in pdf.pages[:10]:
                t = page.extract_text()
                if t:
                    text_parts.append(t)
        resume_text = "\n".join(text_parts)
    except Exception as e:
        raise HTTPException(400, f"Could not parse PDF: {e}")
    if not resume_text.strip():
        raise HTTPException(400, "No text could be extracted from the PDF")
    # Save resume text to profile
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    if not profile:
        profile = StudentProfile(user_id=current_user.id)
        db.add(profile)
        db.commit()
        db.refresh(profile)
    profile.resume_text = resume_text
    db.commit()
    # Run AI analysis
    analysis = ai_analyze_resume(resume_text)
    # Auto-fill skills if extracted and student has none
    if not profile.skills and analysis.get("extracted_skills"):
        profile.skills = ", ".join(analysis["extracted_skills"][:15])
        db.commit()
    _audit(db, current_user.id, "resume_upload", f"Uploaded resume: {file.filename}")
    return {
        "ok": True,
        "resume_text_length": len(resume_text),
        "analysis": analysis,
        "skills_auto_filled": not profile.skills and bool(analysis.get("extracted_skills")),
    }


@router.get("/api/student/skill-gap/{campaign_id}")
def get_skill_gap(
    campaign_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Analyse the skill gap between the student and a specific campaign."""
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    campaign = db.query(Campaign).filter(Campaign.id == campaign_id).first()
    if not campaign:
        raise HTTPException(404, "Campaign not found")
    student_skills = profile.skills if profile else ""
    return ai_skill_gap(student_skills, campaign.required_skills, campaign.role_title)


@router.get("/api/student/assessments", response_model=List[AssessmentOut])
def student_assessments(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """List all published assessments for campaigns the student has applied to."""
    my_apps = db.query(Application).filter(Application.user_id == current_user.id).all()
    campaign_ids = [a.campaign_id for a in my_apps]
    if not campaign_ids:
        return []
    asmts = db.query(Assessment).filter(
        Assessment.campaign_id.in_(campaign_ids),
        Assessment.is_published == True,
    ).all()
    result = []
    for a in asmts:
        out = AssessmentOut.model_validate(a)
        out.submission_count = db.query(AssessmentSubmission).filter(AssessmentSubmission.assessment_id == a.id).count()
        # Check if student already submitted
        existing = db.query(AssessmentSubmission).filter(
            AssessmentSubmission.assessment_id == a.id,
            AssessmentSubmission.user_id == current_user.id,
        ).first()
        out.already_submitted = existing is not None
        result.append(out)
    return result


@router.get("/api/student/interview-slots")
def student_interview_slots(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """List all interview slots for campaigns the student has applied to."""
    my_apps = db.query(Application).filter(Application.user_id == current_user.id).all()
    campaign_ids = [a.campaign_id for a in my_apps]
    if not campaign_ids:
        return []
    slots = db.query(InterviewSlot).filter(InterviewSlot.campaign_id.in_(campaign_ids)).all()
    result = []
    for s in slots:
        out = InterviewSlotOut.model_validate(s)
        bkgs = db.query(InterviewBooking).filter(InterviewBooking.slot_id == s.id).all()
        my_booking = None
        bookings_list = []
        for b in bkgs:
            u = db.query(User).filter(User.id == b.user_id).first()
            bdata = {
                "id": b.id,
                "user_id": b.user_id,
                "status": b.status,
                "student_name": u.full_name if u else "Unknown",
                "is_mine": b.user_id == current_user.id,
            }
            bookings_list.append(bdata)
            if b.user_id == current_user.id:
                my_booking = bdata
        out.bookings = bookings_list
        # Get campaign info
        campaign = db.query(Campaign).filter(Campaign.id == s.campaign_id).first()
        # Return enriched data as dict
        slot_dict = {
            "id": s.id,
            "campaign_id": s.campaign_id,
            "campaign_company": campaign.company_name if campaign else "",
            "campaign_role": campaign.role_title if campaign else "",
            "slot_date": s.slot_date,
            "start_time": s.start_time,
            "end_time": s.end_time,
            "venue": s.venue,
            "max_candidates": s.max_candidates,
            "booked_count": s.booked_count,
            "status": s.status,
            "is_full": s.booked_count >= s.max_candidates,
            "my_booking": my_booking,
            "bookings": bookings_list,
        }
        result.append(slot_dict)
    return result


# ============================================================
#  NOTIFICATIONS
# ============================================================

@router.get("/api/notifications", response_model=List[NotificationOut])
def list_notifications(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    unread_only: bool = False,
):
    q = db.query(Notification).filter(Notification.user_id == current_user.id)
    if unread_only:
        q = q.filter(Notification.is_read == False)
    return q.order_by(desc(Notification.created_at)).limit(50).all()


@router.put("/api/notifications/{notif_id}/read")
def mark_notification_read(
    notif_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    n = db.query(Notification).filter(Notification.id == notif_id, Notification.user_id == current_user.id).first()
    if not n:
        raise HTTPException(404, "Notification not found")
    n.is_read = True
    db.commit()
    return {"ok": True}


@router.put("/api/notifications/read-all")
def mark_all_read(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    db.query(Notification).filter(
        Notification.user_id == current_user.id,
        Notification.is_read == False,
    ).update({"is_read": True})
    db.commit()
    return {"ok": True}


# ============================================================
#  ANALYTICS
# ============================================================

@router.get("/api/analytics/overview", response_model=OverviewStats)
def analytics_overview(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.tpo, UserRole.admin)),
):
    total_students = db.query(User).filter(User.role == UserRole.student).count()
    total_campaigns = db.query(Campaign).count()
    total_applications = db.query(Application).count()
    placed = db.query(Application).filter(Application.status == ApplicationStatus.selected).count()
    placement_rate = round((placed / max(total_students, 1)) * 100, 1)
    avg_pkg_result = db.query(func.avg(Campaign.package_lpa)).filter(Campaign.package_lpa > 0).scalar()
    avg_package = round(float(avg_pkg_result), 2) if avg_pkg_result else 0.0
    active_drives = db.query(Campaign).filter(Campaign.status.in_([CampaignStatus.published, CampaignStatus.active])).count()
    total_recruiters = db.query(User).filter(User.role == UserRole.recruiter).count()
    return OverviewStats(
        total_students=total_students,
        total_campaigns=total_campaigns,
        total_applications=total_applications,
        placed_students=placed,
        placement_rate=placement_rate,
        avg_package=avg_package,
        active_drives=active_drives,
        total_recruiters=total_recruiters,
    )


@router.get("/api/analytics/departments", response_model=List[DepartmentStat])
def analytics_departments(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.tpo, UserRole.admin)),
):
    profiles = db.query(StudentProfile).all()
    dept_map = {}
    for p in profiles:
        br = p.branch or "Unknown"
        if br not in dept_map:
            dept_map[br] = {"total": 0, "placed": 0, "cgpa_sum": 0.0}
        dept_map[br]["total"] += 1
        dept_map[br]["cgpa_sum"] += p.cgpa
        # Check if placed
        placed = db.query(Application).filter(
            Application.user_id == p.user_id,
            Application.status == ApplicationStatus.selected,
        ).first()
        if placed:
            dept_map[br]["placed"] += 1
    return [
        DepartmentStat(
            department=dept,
            total_students=info["total"],
            placed=info["placed"],
            placement_rate=round((info["placed"] / max(info["total"], 1)) * 100, 1),
            avg_cgpa=round(info["cgpa_sum"] / max(info["total"], 1), 2),
        )
        for dept, info in sorted(dept_map.items())
    ]


@router.get("/api/analytics/campaign/{campaign_id}")
def analytics_campaign(
    campaign_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    c = db.query(Campaign).filter(Campaign.id == campaign_id).first()
    if not c:
        raise HTTPException(404, "Campaign not found")
    apps = db.query(Application).filter(Application.campaign_id == campaign_id).all()
    status_counts = {}
    for a in apps:
        s = a.status.value
        status_counts[s] = status_counts.get(s, 0) + 1
    blocks = db.query(BlockInstance).filter(
        BlockInstance.campaign_id == campaign_id, BlockInstance.is_active == True
    ).order_by(BlockInstance.sort_order).all()
    block_stats = []
    for blk in blocks:
        scores = db.query(BlockScore).filter(BlockScore.block_instance_id == blk.id).all()
        avg_score = round(sum(s.blended_score for s in scores) / max(len(scores), 1), 2)
        block_stats.append({
            "block_id": blk.id,
            "block_name": blk.display_name,
            "total_scored": len(scores),
            "avg_score": avg_score,
        })
    return {
        "campaign_id": campaign_id,
        "total_applications": len(apps),
        "status_breakdown": status_counts,
        "block_stats": block_stats,
    }


# ============================================================
#  ADMIN
# ============================================================

@router.get("/api/admin/users", response_model=List[UserOut])
def admin_list_users(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.admin)),
    role: Optional[str] = None,
):
    q = db.query(User)
    if role:
        q = q.filter(User.role == role)
    return q.order_by(desc(User.created_at)).all()


@router.put("/api/admin/users/{user_id}", response_model=UserOut)
def admin_update_user(
    user_id: int,
    data: AdminUserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.admin)),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(404, "User not found")
    if data.is_active is not None:
        user.is_active = data.is_active
    if data.role is not None:
        user.role = data.role
    db.commit()
    db.refresh(user)
    _audit(db, current_user.id, "admin_user_update", f"Updated user #{user_id}")
    return user


@router.get("/api/admin/audit-logs", response_model=List[AuditLogOut])
def admin_audit_logs(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.admin)),
    limit: int = 100,
):
    return db.query(AuditLog).order_by(desc(AuditLog.created_at)).limit(limit).all()


@router.get("/api/admin/stats")
def admin_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.admin)),
):
    return {
        "total_users": db.query(User).count(),
        "students": db.query(User).filter(User.role == UserRole.student).count(),
        "recruiters": db.query(User).filter(User.role == UserRole.recruiter).count(),
        "tpos": db.query(User).filter(User.role == UserRole.tpo).count(),
        "admins": db.query(User).filter(User.role == UserRole.admin).count(),
        "total_campaigns": db.query(Campaign).count(),
        "total_applications": db.query(Application).count(),
        "total_assessments": db.query(Assessment).count(),
        "total_institutions": db.query(Institution).count(),
        "total_companies": db.query(Company).count(),
    }


# ============================================================
#  ADMIN — INSTITUTION CRUD
# ============================================================

@router.post("/api/admin/institutions", response_model=InstitutionOut)
def admin_create_institution(
    data: InstitutionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.admin)),
):
    inst = Institution(name=data.name, city=data.city, state=data.state, inst_type=data.inst_type)
    db.add(inst)
    db.commit()
    db.refresh(inst)
    _audit(db, current_user.id, "create_institution", f"Created institution: {inst.name}")
    return inst


@router.put("/api/admin/institutions/{inst_id}", response_model=InstitutionOut)
def admin_update_institution(
    inst_id: int,
    data: InstitutionUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.admin)),
):
    inst = db.query(Institution).filter(Institution.id == inst_id).first()
    if not inst:
        raise HTTPException(404, "Institution not found")
    for field, val in data.model_dump(exclude_unset=True).items():
        setattr(inst, field, val)
    db.commit()
    db.refresh(inst)
    _audit(db, current_user.id, "update_institution", f"Updated institution #{inst_id}: {inst.name}")
    return inst


@router.delete("/api/admin/institutions/{inst_id}")
def admin_delete_institution(
    inst_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.admin)),
):
    inst = db.query(Institution).filter(Institution.id == inst_id).first()
    if not inst:
        raise HTTPException(404, "Institution not found")
    _audit(db, current_user.id, "delete_institution", f"Deleted institution: {inst.name}")
    db.delete(inst)
    db.commit()
    return {"message": "Institution deleted"}


# ============================================================
#  ADMIN — COMPANY CRUD
# ============================================================

@router.get("/api/companies", response_model=List[CompanyOut])
def list_companies(db: Session = Depends(get_db)):
    """Public endpoint — recruiters use this when creating campaigns."""
    return db.query(Company).order_by(Company.name).all()


@router.post("/api/admin/companies", response_model=CompanyOut)
def admin_create_company(
    data: CompanyCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.admin)),
):
    existing = db.query(Company).filter(Company.name == data.name).first()
    if existing:
        raise HTTPException(400, "Company with this name already exists")
    company = Company(
        name=data.name, website=data.website or "",
        industry=data.industry or "", description=data.description or "",
        logo_url=data.logo_url or "",
    )
    db.add(company)
    db.commit()
    db.refresh(company)
    _audit(db, current_user.id, "create_company", f"Created company: {company.name}")
    return company


@router.put("/api/admin/companies/{company_id}", response_model=CompanyOut)
def admin_update_company(
    company_id: int,
    data: CompanyUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.admin)),
):
    company = db.query(Company).filter(Company.id == company_id).first()
    if not company:
        raise HTTPException(404, "Company not found")
    for field, val in data.model_dump(exclude_unset=True).items():
        setattr(company, field, val)
    db.commit()
    db.refresh(company)
    _audit(db, current_user.id, "update_company", f"Updated company #{company_id}: {company.name}")
    return company


@router.delete("/api/admin/companies/{company_id}")
def admin_delete_company(
    company_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.admin)),
):
    company = db.query(Company).filter(Company.id == company_id).first()
    if not company:
        raise HTTPException(404, "Company not found")
    _audit(db, current_user.id, "delete_company", f"Deleted company: {company.name}")
    db.delete(company)
    db.commit()
    return {"message": "Company deleted"}


# ============================================================
#  FEEDBACK
# ============================================================

@router.post("/api/feedback")
def submit_feedback(
    data: FeedbackCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    fb = Feedback(
        user_id=current_user.id,
        rating=max(1, min(5, data.rating)),
        category=data.category,
        message=data.message[:2000],
    )
    db.add(fb)
    db.commit()
    db.refresh(fb)
    return {"id": fb.id, "message": "Feedback submitted. Thank you!"}


@router.get("/api/feedback")
def list_feedback(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    limit: int = 50,
):
    # TPO / admin see all; students see own
    q = db.query(Feedback)
    if current_user.role in (UserRole.student, UserRole.recruiter):
        q = q.filter(Feedback.user_id == current_user.id)
    rows = q.order_by(desc(Feedback.created_at)).limit(limit).all()
    result = []
    for fb in rows:
        u = db.query(User).filter(User.id == fb.user_id).first()
        result.append({
            "id": fb.id,
            "user_id": fb.user_id,
            "rating": fb.rating,
            "category": fb.category,
            "message": fb.message,
            "created_at": fb.created_at.isoformat() if fb.created_at else None,
            "user_name": u.full_name if u else "Unknown",
        })
    return result


@router.get("/api/feedback/stats")
def feedback_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.tpo, UserRole.admin)),
):
    all_fb = db.query(Feedback).all()
    if not all_fb:
        return {"total": 0, "avg_rating": 0, "by_category": {}, "by_rating": {}}
    by_cat: dict = {}
    by_rating: dict = {}
    total_rating = 0
    for fb in all_fb:
        by_cat[fb.category] = by_cat.get(fb.category, 0) + 1
        by_rating[fb.rating] = by_rating.get(fb.rating, 0) + 1
        total_rating += fb.rating
    return {
        "total": len(all_fb),
        "avg_rating": round(total_rating / len(all_fb), 2),
        "by_category": by_cat,
        "by_rating": by_rating,
    }
