import datetime
from sqlalchemy import (
    Column, Integer, String, Float, Boolean, Text, DateTime, ForeignKey, JSON, Enum as SAEnum
)
from sqlalchemy.orm import relationship
from app.database import Base
import enum


# ──────────────────────── Enums ────────────────────────
class UserRole(str, enum.Enum):
    student = "student"
    recruiter = "recruiter"
    tpo = "tpo"
    admin = "admin"


class CampaignStatus(str, enum.Enum):
    draft = "draft"
    published = "published"
    active = "active"
    completed = "completed"
    archived = "archived"


class ApplicationStatus(str, enum.Enum):
    applied = "applied"
    in_progress = "in_progress"
    shortlisted = "shortlisted"
    selected = "selected"
    rejected = "rejected"
    withdrawn = "withdrawn"


class NotificationType(str, enum.Enum):
    info = "info"
    success = "success"
    warning = "warning"
    error = "error"


# ──────────────────────── Models ────────────────────────

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=False)
    role = Column(SAEnum(UserRole), nullable=False, default=UserRole.student)
    institution_id = Column(Integer, ForeignKey("institutions.id"), nullable=True)
    company_name = Column(String(255), nullable=True)
    avatar_url = Column(String(500), nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    institution = relationship("Institution", back_populates="users")
    student_profile = relationship("StudentProfile", uselist=False, back_populates="user")
    applications = relationship("Application", back_populates="user")
    notifications = relationship("Notification", back_populates="user")


class Institution(Base):
    __tablename__ = "institutions"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    city = Column(String(100))
    state = Column(String(100))
    inst_type = Column(String(50), default="engineering")
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    users = relationship("User", back_populates="institution")
    departments = relationship("Department", back_populates="institution")
    campaigns = relationship("Campaign", back_populates="institution")


class Department(Base):
    __tablename__ = "departments"
    id = Column(Integer, primary_key=True, index=True)
    institution_id = Column(Integer, ForeignKey("institutions.id"), nullable=False)
    name = Column(String(255), nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    institution = relationship("Institution", back_populates="departments")


class StudentProfile(Base):
    __tablename__ = "student_profiles"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    cgpa = Column(Float, default=0.0)
    gpa_scale = Column(Float, default=10.0)
    branch = Column(String(100), default="")
    degree = Column(String(100), default="B.Tech")
    skills = Column(Text, default="")  # comma-separated
    bio = Column(Text, default="")
    resume_text = Column(Text, default="")
    experience_months = Column(Integer, default=0)
    tenth_score = Column(Float, default=0.0)
    twelfth_score = Column(Float, default=0.0)
    projects_count = Column(Integer, default=0)
    certifications_count = Column(Integer, default=0)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    user = relationship("User", back_populates="student_profile")


class Campaign(Base):
    __tablename__ = "campaigns"
    id = Column(Integer, primary_key=True, index=True)
    institution_id = Column(Integer, ForeignKey("institutions.id"), nullable=True)
    created_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    company_name = Column(String(255), nullable=False)
    role_title = Column(String(255), nullable=False)
    jd_text = Column(Text, default="")
    package_lpa = Column(Float, default=0.0)
    status = Column(SAEnum(CampaignStatus), default=CampaignStatus.draft)
    min_cgpa = Column(Float, default=0.0)
    preferred_branches = Column(Text, default="")  # comma-separated
    required_skills = Column(Text, default="")  # comma-separated
    drive_date = Column(DateTime, nullable=True)
    max_applications = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    creator = relationship("User", foreign_keys=[created_by])
    institution = relationship("Institution", back_populates="campaigns")
    block_instances = relationship("BlockInstance", back_populates="campaign", order_by="BlockInstance.sort_order")
    applications = relationship("Application", back_populates="campaign")
    assessments = relationship("Assessment", back_populates="campaign")
    interview_slots = relationship("InterviewSlot", back_populates="campaign")


class BlockType(Base):
    __tablename__ = "block_types"
    id = Column(Integer, primary_key=True, index=True)
    slug = Column(String(50), unique=True, nullable=False)
    display_name = Column(String(100), nullable=False)
    icon = Column(String(50), default="box")
    description = Column(Text, default="")
    auto_scoreable = Column(Boolean, default=False)
    default_duration = Column(Integer, default=60)
    category = Column(String(50), default="evaluation")
    is_system = Column(Boolean, default=True)


class BlockInstance(Base):
    __tablename__ = "block_instances"
    id = Column(Integer, primary_key=True, index=True)
    campaign_id = Column(Integer, ForeignKey("campaigns.id"), nullable=False)
    block_type_slug = Column(String(50), nullable=False)
    display_name = Column(String(255), nullable=False)
    sort_order = Column(Integer, default=0)
    weight_percentage = Column(Float, default=10.0)
    threshold = Column(Float, default=0.0)
    is_eliminatory = Column(Boolean, default=False)
    ai_enabled = Column(Boolean, default=True)
    ai_weight_ratio = Column(Float, default=0.7)
    duration_minutes = Column(Integer, default=60)
    question_count = Column(Integer, default=0)
    difficulty = Column(String(20), default="medium")
    is_active = Column(Boolean, default=True)
    config_json = Column(JSON, default=dict)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    campaign = relationship("Campaign", back_populates="block_instances")
    block_scores = relationship("BlockScore", back_populates="block_instance")


class Application(Base):
    __tablename__ = "applications"
    id = Column(Integer, primary_key=True, index=True)
    campaign_id = Column(Integer, ForeignKey("campaigns.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    status = Column(SAEnum(ApplicationStatus), default=ApplicationStatus.applied)
    current_block_index = Column(Integer, default=0)
    final_score = Column(Float, default=0.0)
    rank = Column(Integer, nullable=True)
    is_eliminated = Column(Boolean, default=False)
    submitted_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    campaign = relationship("Campaign", back_populates="applications")
    user = relationship("User", back_populates="applications")
    block_scores = relationship("BlockScore", back_populates="application")


class BlockScore(Base):
    __tablename__ = "block_scores"
    id = Column(Integer, primary_key=True, index=True)
    application_id = Column(Integer, ForeignKey("applications.id"), nullable=False)
    block_instance_id = Column(Integer, ForeignKey("block_instances.id"), nullable=False)
    ai_score = Column(Float, default=0.0)
    manual_score = Column(Float, default=0.0)
    blended_score = Column(Float, default=0.0)
    feedback = Column(Text, default="")
    scored_at = Column(DateTime, default=datetime.datetime.utcnow)

    application = relationship("Application", back_populates="block_scores")
    block_instance = relationship("BlockInstance", back_populates="block_scores")


class Assessment(Base):
    __tablename__ = "assessments"
    id = Column(Integer, primary_key=True, index=True)
    campaign_id = Column(Integer, ForeignKey("campaigns.id"), nullable=False)
    block_instance_id = Column(Integer, ForeignKey("block_instances.id"), nullable=True)
    created_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    title = Column(String(255), nullable=False)
    description = Column(Text, default="")
    assessment_type = Column(String(50), default="mcq")
    duration_minutes = Column(Integer, default=30)
    total_points = Column(Integer, default=100)
    questions_json = Column(JSON, default=list)
    is_published = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    campaign = relationship("Campaign", back_populates="assessments")
    submissions = relationship("AssessmentSubmission", back_populates="assessment")


class AssessmentSubmission(Base):
    __tablename__ = "assessment_submissions"
    id = Column(Integer, primary_key=True, index=True)
    assessment_id = Column(Integer, ForeignKey("assessments.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    application_id = Column(Integer, ForeignKey("applications.id"), nullable=True)
    answers_json = Column(JSON, default=list)
    score = Column(Float, default=0.0)
    total_possible = Column(Float, default=100.0)
    started_at = Column(DateTime, default=datetime.datetime.utcnow)
    submitted_at = Column(DateTime, nullable=True)

    assessment = relationship("Assessment", back_populates="submissions")
    user = relationship("User")


class InterviewSlot(Base):
    __tablename__ = "interview_slots"
    id = Column(Integer, primary_key=True, index=True)
    campaign_id = Column(Integer, ForeignKey("campaigns.id"), nullable=False)
    created_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    slot_date = Column(String(20), nullable=False)
    start_time = Column(String(10), nullable=False)
    end_time = Column(String(10), nullable=False)
    venue = Column(String(255), default="Online")
    max_candidates = Column(Integer, default=1)
    booked_count = Column(Integer, default=0)
    status = Column(String(20), default="available")
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    campaign = relationship("Campaign", back_populates="interview_slots")
    bookings = relationship("InterviewBooking", back_populates="slot")


class InterviewBooking(Base):
    __tablename__ = "interview_bookings"
    id = Column(Integer, primary_key=True, index=True)
    slot_id = Column(Integer, ForeignKey("interview_slots.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    application_id = Column(Integer, ForeignKey("applications.id"), nullable=True)
    status = Column(String(20), default="confirmed")
    booked_at = Column(DateTime, default=datetime.datetime.utcnow)

    slot = relationship("InterviewSlot", back_populates="bookings")
    user = relationship("User")


class Notification(Base):
    __tablename__ = "notifications"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    title = Column(String(255), nullable=False)
    message = Column(Text, default="")
    notif_type = Column(SAEnum(NotificationType), default=NotificationType.info)
    is_read = Column(Boolean, default=False)
    link = Column(String(500), nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    user = relationship("User", back_populates="notifications")


class Company(Base):
    __tablename__ = "companies"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False, unique=True)
    website = Column(String(500), default="")
    industry = Column(String(100), default="")
    description = Column(Text, default="")
    logo_url = Column(String(500), default="")
    created_at = Column(DateTime, default=datetime.datetime.utcnow)


class AuditLog(Base):
    __tablename__ = "audit_logs"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    action = Column(String(100), nullable=False)
    detail = Column(Text, default="")
    ip_address = Column(String(50), nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)


class Feedback(Base):
    __tablename__ = "feedbacks"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    rating = Column(Integer, default=5)  # 1-5
    category = Column(String(50), default="general")  # general, bug, feature, ai, ux
    message = Column(Text, default="")
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    user = relationship("User")
