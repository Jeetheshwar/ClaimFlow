from __future__ import annotations

import uuid
from datetime import date, datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field

from app.models.claim import ClaimStatus, FileProcessingStatus, FileType, RepairDecision


class ClaimCreate(BaseModel):
    claim_number: str = Field(min_length=1, max_length=100)
    insured_name: str = Field(min_length=1, max_length=255)
    date_of_loss: date | None = None
    policy_number: str | None = Field(default=None, max_length=100)
    vehicle_year: int | None = Field(default=None, ge=1900, le=2100)
    vehicle_make: str | None = Field(default=None, max_length=100)
    vehicle_model: str | None = Field(default=None, max_length=100)
    vehicle_vin: str | None = Field(default=None, max_length=50)


class ClaimUpdate(BaseModel):
    claim_number: str | None = Field(default=None, min_length=1, max_length=100)
    insured_name: str | None = Field(default=None, min_length=1, max_length=255)
    date_of_loss: date | None = None
    policy_number: str | None = Field(default=None, max_length=100)
    vehicle_year: int | None = Field(default=None, ge=1900, le=2100)
    vehicle_make: str | None = Field(default=None, max_length=100)
    vehicle_model: str | None = Field(default=None, max_length=100)
    vehicle_vin: str | None = Field(default=None, max_length=50)
    claim_status: ClaimStatus | None = None


class ClaimRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    claim_number: str
    insured_name: str
    date_of_loss: date | None
    policy_number: str | None
    vehicle_year: int | None
    vehicle_make: str | None
    vehicle_model: str | None
    vehicle_vin: str | None
    claim_status: ClaimStatus
    ai_summary: str | None
    total_estimated_cost: Decimal | None
    created_at: datetime
    updated_at: datetime


class ClaimFileRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    claim_id: uuid.UUID
    file_name: str
    file_type: FileType
    mime_type: str | None
    file_size: int | None
    processing_status: FileProcessingStatus
    extracted_text: str | None
    ai_analysis: dict | None
    created_at: datetime
    download_url: str | None = None


class DamageAssessmentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    claim_id: uuid.UUID
    claim_file_id: uuid.UUID
    damaged_area: str
    damage_type: str
    severity_score: int
    damage_description: str | None
    repair_or_replace: RepairDecision
    estimated_cost: Decimal | None
    confidence_score: Decimal | None
    created_at: datetime


class ClaimDetail(ClaimRead):
    files: list[ClaimFileRead] = Field(default_factory=list)
    damage_assessments: list[DamageAssessmentRead] = Field(default_factory=list)


class ClaimListResponse(BaseModel):
    items: list[ClaimRead]
    total: int
    limit: int
    offset: int


class DashboardStats(BaseModel):
    total_claims: int
    processing_claims: int
    review_claims: int
    complete_claims: int
    completed_this_month: int
    avg_processing_minutes: float | None = None
    est_value_pipeline: Decimal | None = None
    processed_today: int = 0

