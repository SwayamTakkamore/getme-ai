from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List, Any
from datetime import datetime
from app.models import UserRole, CampaignStatus, ApplicationStatus


# ──────────────────────── Auth ────────────────────────

class UserRegister(BaseModel):
    email: str
    password: str = Field(min_length=6)
    full_name: str
    role: UserRole = UserRole.student
    institution_id: Optional[int] = None
    company_name: Optional[str] = None
    branch: Optional[str] = ""
    degree: Optional[str] = "B.Tech"


class UserLogin(BaseModel):
    email: str
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: "UserOut"


class UserOut(BaseModel):
    id: int
    email: str
    full_name: str
    role: UserRole
    institution_id: Optional[int] = None
    company_name: Optional[str] = None
    avatar_url: Optional[str] = None
    is_active: bool = True
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    avatar_url: Optional[str] = None
    institution_id: Optional[int] = None


# ──────────────────────── Institution ────────────────────────

class InstitutionCreate(BaseModel):
    name: str
    city: Optional[str] = None
    state: Optional[str] = None
    inst_type: Optional[str] = "engineering"

class InstitutionUpdate(BaseModel):
    name: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    inst_type: Optional[str] = None

class InstitutionOut(BaseModel):
    id: int
    name: str
    city: Optional[str] = None
    state: Optional[str] = None
    inst_type: Optional[str] = None

    class Config:
        from_attributes = True


# ──────────────────────── Company ────────────────────────

class CompanyCreate(BaseModel):
    name: str
    website: Optional[str] = ""
    industry: Optional[str] = ""
    description: Optional[str] = ""
    logo_url: Optional[str] = ""

class CompanyUpdate(BaseModel):
    name: Optional[str] = None
    website: Optional[str] = None
    industry: Optional[str] = None
    description: Optional[str] = None
    logo_url: Optional[str] = None

class CompanyOut(BaseModel):
    id: int
    name: str
    website: str = ""
    industry: str = ""
    description: str = ""
    logo_url: str = ""
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# ──────────────────────── Student Profile ────────────────────────

class StudentProfileOut(BaseModel):
    id: int
    user_id: int
    cgpa: float = 0.0
    gpa_scale: float = 10.0
    branch: str = ""
    degree: str = "B.Tech"
    skills: str = ""
    bio: str = ""
    resume_text: str = ""
    experience_months: int = 0
    tenth_score: float = 0.0
    twelfth_score: float = 0.0
    projects_count: int = 0
    certifications_count: int = 0

    class Config:
        from_attributes = True


class StudentProfileUpdate(BaseModel):
    cgpa: Optional[float] = None
    gpa_scale: Optional[float] = None
    branch: Optional[str] = None
    degree: Optional[str] = None
    skills: Optional[str] = None
    bio: Optional[str] = None
    resume_text: Optional[str] = None
    experience_months: Optional[int] = None
    tenth_score: Optional[float] = None
    twelfth_score: Optional[float] = None
    projects_count: Optional[int] = None
    certifications_count: Optional[int] = None


# ──────────────────────── Campaign ────────────────────────

class CampaignCreate(BaseModel):
    company_name: str
    role_title: str
    jd_text: str = ""
    package_lpa: float = 0.0
    min_cgpa: float = 0.0
    preferred_branches: str = ""
    required_skills: str = ""
    drive_date: Optional[str] = None  # ISO string
    max_applications: int = 0
    institution_id: Optional[int] = None


class CampaignUpdate(BaseModel):
    company_name: Optional[str] = None
    role_title: Optional[str] = None
    jd_text: Optional[str] = None
    package_lpa: Optional[float] = None
    status: Optional[CampaignStatus] = None
    min_cgpa: Optional[float] = None
    preferred_branches: Optional[str] = None
    required_skills: Optional[str] = None
    drive_date: Optional[str] = None
    max_applications: Optional[int] = None


class CampaignOut(BaseModel):
    id: int
    institution_id: Optional[int] = None
    created_by: int
    company_name: str
    role_title: str
    jd_text: str = ""
    package_lpa: float = 0.0
    status: CampaignStatus
    min_cgpa: float = 0.0
    preferred_branches: str = ""
    required_skills: str = ""
    drive_date: Optional[datetime] = None
    max_applications: int = 0
    created_at: Optional[datetime] = None
    application_count: Optional[int] = 0
    block_count: Optional[int] = 0

    class Config:
        from_attributes = True


# ──────────────────────── Block Types ────────────────────────

class BlockTypeOut(BaseModel):
    id: int
    slug: str
    display_name: str
    icon: str = "box"
    description: str = ""
    auto_scoreable: bool = False
    default_duration: int = 60
    category: str = "evaluation"

    class Config:
        from_attributes = True


# ──────────────────────── Block Instances ────────────────────────

class BlockInstanceCreate(BaseModel):
    block_type_slug: str
    display_name: str
    sort_order: int = 0
    weight_percentage: float = 10.0
    threshold: float = 0.0
    is_eliminatory: bool = False
    ai_enabled: bool = True
    ai_weight_ratio: float = 0.7
    duration_minutes: int = 60
    question_count: int = 0
    difficulty: str = "medium"
    config_json: dict = {}


class BlockInstanceUpdate(BaseModel):
    display_name: Optional[str] = None
    sort_order: Optional[int] = None
    weight_percentage: Optional[float] = None
    threshold: Optional[float] = None
    is_eliminatory: Optional[bool] = None
    ai_enabled: Optional[bool] = None
    ai_weight_ratio: Optional[float] = None
    duration_minutes: Optional[int] = None
    question_count: Optional[int] = None
    difficulty: Optional[str] = None
    is_active: Optional[bool] = None
    config_json: Optional[dict] = None


class BlockInstanceOut(BaseModel):
    id: int
    campaign_id: int
    block_type_slug: str
    display_name: str
    sort_order: int
    weight_percentage: float
    threshold: float
    is_eliminatory: bool
    ai_enabled: bool
    ai_weight_ratio: float
    duration_minutes: int
    question_count: int
    difficulty: str
    is_active: bool
    config_json: dict = {}

    class Config:
        from_attributes = True


class BlockReorder(BaseModel):
    block_ids: List[int]


class PresetApply(BaseModel):
    preset_name: str  # tech_hiring, mass_recruitment, internship, etc.


# ──────────────────────── Application ────────────────────────

class ApplicationOut(BaseModel):
    id: int
    campaign_id: int
    user_id: int
    status: ApplicationStatus
    current_block_index: int = 0
    final_score: float = 0.0
    rank: Optional[int] = None
    is_eliminated: bool = False
    submitted_at: Optional[datetime] = None
    student_name: Optional[str] = None
    student_email: Optional[str] = None
    student_branch: Optional[str] = None
    student_cgpa: Optional[float] = None
    # Campaign details (for my-applications)
    campaign_company_name: Optional[str] = None
    campaign_role_title: Optional[str] = None
    campaign_status: Optional[str] = None
    campaign_package_lpa: Optional[float] = None

    class Config:
        from_attributes = True


class ScoreUpdate(BaseModel):
    block_instance_id: int
    ai_score: float = 0.0
    manual_score: float = 0.0
    feedback: str = ""


# ──────────────────────── Block Score ────────────────────────

class BlockScoreOut(BaseModel):
    id: int
    application_id: int
    block_instance_id: int
    ai_score: float = 0.0
    manual_score: float = 0.0
    blended_score: float = 0.0
    feedback: str = ""
    scored_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# ──────────────────────── Assessment ────────────────────────

class QuestionSchema(BaseModel):
    id: int
    question: str
    options: List[str] = []
    correct_answer: Optional[int] = None  # index of correct option
    points: int = 10
    question_type: str = "mcq"  # mcq, coding, short_answer


class AssessmentCreate(BaseModel):
    campaign_id: int
    block_instance_id: Optional[int] = None
    title: str
    description: str = ""
    assessment_type: str = "mcq"
    duration_minutes: int = 30
    total_points: int = 100
    questions_json: List[dict] = []
    is_published: bool = False


class AssessmentOut(BaseModel):
    id: int
    campaign_id: int
    block_instance_id: Optional[int] = None
    created_by: int
    title: str
    description: str = ""
    assessment_type: str = "mcq"
    duration_minutes: int = 30
    total_points: int = 100
    questions_json: List[Any] = []
    is_published: bool = False
    created_at: Optional[datetime] = None
    submission_count: Optional[int] = 0
    already_submitted: Optional[bool] = False

    class Config:
        from_attributes = True


class AssessmentSubmit(BaseModel):
    answers_json: List[dict]


class SubmissionOut(BaseModel):
    id: int
    assessment_id: int
    user_id: int
    score: float = 0.0
    total_possible: float = 100.0
    answers_json: List[Any] = []
    started_at: Optional[datetime] = None
    submitted_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# ──────────────────────── Interview ────────────────────────

class InterviewSlotCreate(BaseModel):
    campaign_id: int
    slot_date: str
    start_time: str
    end_time: str
    venue: str = "Online"
    max_candidates: int = 1


class InterviewSlotOut(BaseModel):
    id: int
    campaign_id: int
    slot_date: str
    start_time: str
    end_time: str
    venue: str
    max_candidates: int
    booked_count: int
    status: str
    created_at: Optional[datetime] = None
    bookings: List[Any] = []

    class Config:
        from_attributes = True


class BookingOut(BaseModel):
    id: int
    slot_id: int
    user_id: int
    status: str
    booked_at: Optional[datetime] = None
    student_name: Optional[str] = None

    class Config:
        from_attributes = True


# ──────────────────────── Notification ────────────────────────

class NotificationOut(BaseModel):
    id: int
    title: str
    message: str = ""
    notif_type: str = "info"
    is_read: bool = False
    link: Optional[str] = None
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# ──────────────────────── Analytics ────────────────────────

class OverviewStats(BaseModel):
    total_students: int = 0
    total_campaigns: int = 0
    total_applications: int = 0
    placed_students: int = 0
    placement_rate: float = 0.0
    avg_package: float = 0.0
    active_drives: int = 0
    total_recruiters: int = 0


class DepartmentStat(BaseModel):
    department: str
    total_students: int = 0
    placed: int = 0
    placement_rate: float = 0.0
    avg_cgpa: float = 0.0


# ──────────────────────── Admin ────────────────────────

class AuditLogOut(BaseModel):
    id: int
    user_id: Optional[int] = None
    action: str
    detail: str = ""
    ip_address: Optional[str] = None
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class AdminUserUpdate(BaseModel):
    is_active: Optional[bool] = None
    role: Optional[UserRole] = None


# ──────────────────────── Leaderboard ────────────────────────

class LeaderboardEntry(BaseModel):
    rank: int
    user_id: int
    student_name: str
    branch: str = ""
    cgpa: float = 0.0
    final_score: float = 0.0
    status: str = ""
    block_scores: List[BlockScoreOut] = []


# ──────────────────────── Feedback ────────────────────────

class FeedbackCreate(BaseModel):
    rating: int = 5
    category: str = "general"
    message: str = ""

class FeedbackOut(BaseModel):
    id: int
    user_id: int
    rating: int
    category: str
    message: str
    created_at: Optional[datetime] = None
    user_name: Optional[str] = None

    class Config:
        from_attributes = True
