from __future__ import annotations

import enum
import uuid
from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import Date, DateTime, ForeignKey, Integer, Numeric, String, Text, func
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.types import Enum as SQLEnum

from app.core.database import Base


def enum_values(enum_cls: type[enum.Enum]) -> list[str]:
    return [item.value for item in enum_cls]


class ClaimStatus(str, enum.Enum):
    DRAFT = "draft"
    PROCESSING = "processing"
    REVIEW = "review"
    COMPLETE = "complete"


class FileType(str, enum.Enum):
    DAMAGE_PHOTO = "damage_photo"
    POLICE_REPORT = "police_report"
    MEDICAL_RECORD = "medical_record"
    ESTIMATE = "estimate"
    OTHER = "other"


class FileProcessingStatus(str, enum.Enum):
    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"


class RepairDecision(str, enum.Enum):
    REPAIR = "repair"
    REPLACE = "replace"
    INSPECT_FURTHER = "inspect_further"


class TimestampMixin:
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )


class Claim(TimestampMixin, Base):
    __tablename__ = "claims"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    claim_number: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    insured_name: Mapped[str] = mapped_column(String(255), nullable=False)
    date_of_loss: Mapped[date | None] = mapped_column(Date, nullable=True)
    policy_number: Mapped[str | None] = mapped_column(String(100), nullable=True)
    vehicle_year: Mapped[int | None] = mapped_column(Integer, nullable=True)
    vehicle_make: Mapped[str | None] = mapped_column(String(100), nullable=True)
    vehicle_model: Mapped[str | None] = mapped_column(String(100), nullable=True)
    vehicle_vin: Mapped[str | None] = mapped_column(String(50), nullable=True)
    claim_status: Mapped[ClaimStatus] = mapped_column(
        SQLEnum(ClaimStatus, values_callable=enum_values, name="claim_status"),
        default=ClaimStatus.DRAFT,
        server_default=ClaimStatus.DRAFT.value,
        nullable=False,
    )
    ai_summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    total_estimated_cost: Mapped[Decimal | None] = mapped_column(Numeric(10, 2), nullable=True)
    deleted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    user: Mapped["User"] = relationship("User", back_populates="claims")
    files: Mapped[list["ClaimFile"]] = relationship(
        "ClaimFile", back_populates="claim", cascade="all, delete-orphan", order_by="ClaimFile.created_at"
    )
    damage_assessments: Mapped[list["DamageAssessment"]] = relationship(
        "DamageAssessment",
        back_populates="claim",
        cascade="all, delete-orphan",
        order_by="DamageAssessment.created_at",
    )


class ClaimFile(Base):
    __tablename__ = "claim_files"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    claim_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("claims.id", ondelete="CASCADE"), nullable=False, index=True
    )
    file_name: Mapped[str] = mapped_column(String(500), nullable=False)
    file_type: Mapped[FileType] = mapped_column(
        SQLEnum(FileType, values_callable=enum_values, name="file_type"),
        default=FileType.OTHER,
        server_default=FileType.OTHER.value,
        nullable=False,
    )
    s3_key: Mapped[str] = mapped_column(String(1000), nullable=False)
    mime_type: Mapped[str | None] = mapped_column(String(100), nullable=True)
    file_size: Mapped[int | None] = mapped_column(Integer, nullable=True)
    processing_status: Mapped[FileProcessingStatus] = mapped_column(
        SQLEnum(FileProcessingStatus, values_callable=enum_values, name="file_processing_status"),
        default=FileProcessingStatus.PENDING,
        server_default=FileProcessingStatus.PENDING.value,
        nullable=False,
        index=True,
    )
    extracted_text: Mapped[str | None] = mapped_column(Text, nullable=True)
    ai_analysis: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    claim: Mapped["Claim"] = relationship("Claim", back_populates="files")
    damage_assessments: Mapped[list["DamageAssessment"]] = relationship(
        "DamageAssessment", back_populates="claim_file", cascade="all, delete-orphan"
    )


class DamageAssessment(Base):
    __tablename__ = "damage_assessments"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    claim_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("claims.id", ondelete="CASCADE"), nullable=False, index=True
    )
    claim_file_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("claim_files.id", ondelete="CASCADE"), nullable=False, index=True
    )
    damaged_area: Mapped[str] = mapped_column(String(100), nullable=False)
    damage_type: Mapped[str] = mapped_column(String(100), nullable=False)
    severity_score: Mapped[int] = mapped_column(Integer, nullable=False)
    damage_description: Mapped[str | None] = mapped_column(Text, nullable=True)
    repair_or_replace: Mapped[RepairDecision] = mapped_column(
        SQLEnum(RepairDecision, values_callable=enum_values, name="repair_decision"),
        nullable=False,
    )
    estimated_cost: Mapped[Decimal | None] = mapped_column(Numeric(10, 2), nullable=True)
    confidence_score: Mapped[Decimal | None] = mapped_column(Numeric(3, 2), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    claim: Mapped["Claim"] = relationship("Claim", back_populates="damage_assessments")
    claim_file: Mapped["ClaimFile"] = relationship("ClaimFile", back_populates="damage_assessments")

