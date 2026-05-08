from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field


class DamageAreaAnalysis(BaseModel):
    area: str
    damage_type: Literal["dent", "scratch", "crack", "tear", "total_loss", "paint_damage"]
    severity_score: int = Field(ge=1, le=5)
    description: str
    repair_or_replace: Literal["repair", "replace", "inspect_further"]
    estimated_cost_usd: float | None = None
    confidence: float = Field(ge=0.0, le=1.0)


class DamagePhotoAnalysis(BaseModel):
    damaged_areas: list[DamageAreaAnalysis]
    overall_assessment: str
    safety_concerns: list[str] = Field(default_factory=list)
    pre_existing_damage: str


class DocumentKeyFacts(BaseModel):
    date_of_incident: str | None = None
    location: str | None = None
    parties_involved: list[str] = Field(default_factory=list)
    injuries_reported: list[str] = Field(default_factory=list)
    witnesses: list[str] = Field(default_factory=list)
    officer_name: str | None = None
    report_number: str | None = None


class DocumentAnalysis(BaseModel):
    document_type: Literal["police_report", "medical_record", "repair_estimate", "unknown"]
    key_facts: DocumentKeyFacts
    summary: str
    relevance_to_claim: Literal["high", "medium", "low"]
    flags: list[str] = Field(default_factory=list)

