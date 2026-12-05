from datetime import datetime

from sqlalchemy import (
    Boolean,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from .db import Base


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    name: Mapped[str] = mapped_column(String(255))
    resume_text: Mapped[str] = mapped_column(Text, default="")
    profile: Mapped[dict] = mapped_column(JSONB, default=dict)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )


class Startup(Base):
    __tablename__ = "startups"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    name: Mapped[str] = mapped_column(String(255))
    domain: Mapped[str] = mapped_column(String(255), index=True)
    city: Mapped[str] = mapped_column(String(100))
    sector: Mapped[str] = mapped_column(String(100), index=True)
    stage: Mapped[str] = mapped_column(String(50))
    careers_url: Mapped[str] = mapped_column(Text)
    board_type: Mapped[str] = mapped_column(String(50))
    board_slug: Mapped[str] = mapped_column(String(120))
    founder_name: Mapped[str] = mapped_column(String(255))
    founder_role: Mapped[str] = mapped_column(String(120))
    founder_linkedin: Mapped[str | None] = mapped_column(Text, nullable=True)
    founder_bio: Mapped[str] = mapped_column(Text, default="")
    why_picked: Mapped[str] = mapped_column(Text, default="")
    source_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    tech: Mapped[list] = mapped_column(JSONB, default=list)
    hiring_email_published: Mapped[str | None] = mapped_column(String(255), nullable=True)
    email_pattern: Mapped[str | None] = mapped_column(String(120), nullable=True)
    mx_ok: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    mx_host: Mapped[str | None] = mapped_column(String(255), nullable=True)
    mx_checked_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    last_verified: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    last_sync_status: Mapped[str | None] = mapped_column(String(32), nullable=True)


class Job(Base):
    __tablename__ = "jobs"
    __table_args__ = (UniqueConstraint("startup_id", "external_id"),)

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    startup_id: Mapped[str] = mapped_column(
        ForeignKey("startups.id", ondelete="CASCADE"), index=True
    )
    external_id: Mapped[str] = mapped_column(String(128))
    title: Mapped[str] = mapped_column(String(255))
    provider: Mapped[str] = mapped_column(String(32), index=True, default="")
    location: Mapped[str] = mapped_column(String(255), default="")
    level: Mapped[str] = mapped_column(String(50), default="early")
    workplace: Mapped[str] = mapped_column(String(50), default="onsite")
    apply_url: Mapped[str] = mapped_column(Text)
    posted_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    first_seen: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    last_seen: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, index=True)
    raw: Mapped[dict] = mapped_column(JSONB, default=dict)


class Outreach(Base):
    __tablename__ = "outreach"
    __table_args__ = (UniqueConstraint("user_id", "startup_id"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    user_id: Mapped[str] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    startup_id: Mapped[str] = mapped_column(
        ForeignKey("startups.id", ondelete="CASCADE"), index=True
    )
    status: Mapped[str] = mapped_column(String(32), default="to_contact")
    subject: Mapped[str | None] = mapped_column(Text, nullable=True)
    body: Mapped[str | None] = mapped_column(Text, nullable=True)
    tone: Mapped[str] = mapped_column(String(32), default="direct")
    first_sent_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    next_followup_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    followup_count: Mapped[int] = mapped_column(Integer, default=0)
    reply_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )
