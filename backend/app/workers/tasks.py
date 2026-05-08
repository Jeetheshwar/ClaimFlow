from __future__ import annotations

import uuid
from decimal import Decimal

from sqlalchemy import delete, select
from sqlalchemy.orm import selectinload

from app.core.database import SyncSessionLocal
from app.models.claim import (
    Claim,
    ClaimFile,
    ClaimStatus,
    DamageAssessment,
    FileProcessingStatus,
    FileType,
    RepairDecision,
)
from app.services.ai import analyze_damage_photo, extract_document_info
from app.services.ocr import extract_pdf_text
from app.services.rate_limit import allow_ai_file_processing
from app.services.storage import storage
from app.workers.celery_app import celery_app


def _classify_file(claim_file: ClaimFile, content: bytes) -> FileType:
    mime = (claim_file.mime_type or "").lower()
    name = claim_file.file_name.lower()
    if mime.startswith("image/"):
        return FileType.DAMAGE_PHOTO
    if mime == "application/pdf":
        if "police" in name or "crash" in name or "incident" in name:
            return FileType.POLICE_REPORT
        if "medical" in name or "injury" in name or "hospital" in name:
            return FileType.MEDICAL_RECORD
        if "estimate" in name or "repair" in name:
            return FileType.ESTIMATE
    return claim_file.file_type or FileType.OTHER


@celery_app.task(bind=True, name="process_claim_file", max_retries=20)
def process_claim_file(self, file_id: str, user_id: str | None = None) -> str:
    if user_id and not allow_ai_file_processing(user_id):
        raise self.retry(countdown=15)

    session = SyncSessionLocal()
    try:
        claim_file = session.get(ClaimFile, uuid.UUID(file_id))
        if claim_file is None:
            return "missing"

        claim = session.get(Claim, claim_file.claim_id)
        if claim is None:
            return "missing_claim"

        claim_file.processing_status = FileProcessingStatus.PROCESSING
        claim.claim_status = ClaimStatus.PROCESSING
        session.commit()

        content = storage.download_bytes(claim_file.s3_key)
        claim_file.file_type = _classify_file(claim_file, content)

        session.execute(delete(DamageAssessment).where(DamageAssessment.claim_file_id == claim_file.id))

        try:
            if (claim_file.mime_type or "").lower().startswith("image/"):
                analysis = analyze_damage_photo(content, claim_file.mime_type)
                claim_file.ai_analysis = analysis.model_dump(mode="json")
                for area in analysis.damaged_areas:
                    session.add(
                        DamageAssessment(
                            claim_id=claim_file.claim_id,
                            claim_file_id=claim_file.id,
                            damaged_area=area.area,
                            damage_type=area.damage_type,
                            severity_score=area.severity_score,
                            damage_description=area.description,
                            repair_or_replace=RepairDecision(area.repair_or_replace),
                            estimated_cost=(
                                Decimal(str(area.estimated_cost_usd))
                                if area.estimated_cost_usd is not None
                                else None
                            ),
                            confidence_score=Decimal(str(area.confidence)),
                        )
                    )
            elif (claim_file.mime_type or "").lower() == "application/pdf":
                extracted_text = extract_pdf_text(content)
                analysis = extract_document_info(extracted_text)
                claim_file.extracted_text = extracted_text
                claim_file.ai_analysis = analysis.model_dump(mode="json")
                if analysis.document_type == "police_report":
                    claim_file.file_type = FileType.POLICE_REPORT
                elif analysis.document_type == "medical_record":
                    claim_file.file_type = FileType.MEDICAL_RECORD
                elif analysis.document_type == "repair_estimate":
                    claim_file.file_type = FileType.ESTIMATE
            else:
                claim_file.ai_analysis = {"summary": "Unsupported file type. Manual review required."}

            claim_file.processing_status = FileProcessingStatus.COMPLETED
            session.commit()
        except Exception as exc:
            claim_file.processing_status = FileProcessingStatus.FAILED
            claim_file.ai_analysis = {"error": str(exc), "fallback": "manual_review_required"}
            session.commit()

        aggregate_claim_summary.delay(str(claim_file.claim_id))
        return claim_file.processing_status.value
    finally:
        session.close()


@celery_app.task(name="aggregate_claim_summary")
def aggregate_claim_summary(claim_id: str) -> str:
    session = SyncSessionLocal()
    try:
        claim = (
            session.execute(
                select(Claim)
                .where(Claim.id == uuid.UUID(claim_id))
                .options(selectinload(Claim.files), selectinload(Claim.damage_assessments))
            )
            .scalars()
            .unique()
            .one_or_none()
        )
        if claim is None:
            return "missing"

        if any(
            claim_file.processing_status
            in {FileProcessingStatus.PENDING, FileProcessingStatus.PROCESSING}
            for claim_file in claim.files
        ):
            return "waiting"

        total = sum(
            (assessment.estimated_cost or Decimal("0.00")) for assessment in claim.damage_assessments
        )
        claim.total_estimated_cost = total

        completed_files = [
            claim_file for claim_file in claim.files if claim_file.processing_status == FileProcessingStatus.COMPLETED
        ]
        failed_count = len(
            [claim_file for claim_file in claim.files if claim_file.processing_status == FileProcessingStatus.FAILED]
        )
        highest_severity = max(
            [assessment.severity_score for assessment in claim.damage_assessments],
            default=None,
        )
        areas = sorted({assessment.damaged_area for assessment in claim.damage_assessments})
        document_summaries = [
            claim_file.ai_analysis.get("summary")
            for claim_file in completed_files
            if isinstance(claim_file.ai_analysis, dict) and claim_file.ai_analysis.get("summary")
        ]

        summary_parts = []
        if areas:
            summary_parts.append(
                f"Damage identified in {', '.join(areas)}"
                + (f" with max severity {highest_severity}/5." if highest_severity else ".")
            )
        else:
            summary_parts.append("No structured vehicle damage was identified from the uploaded files.")
        summary_parts.append(f"Estimated visible repair cost totals ${float(total):,.2f}.")
        if document_summaries:
            summary_parts.append("Document notes: " + " ".join(document_summaries[:2]))
        if failed_count:
            summary_parts.append(f"{failed_count} file(s) require manual review due to processing failure.")

        claim.ai_summary = " ".join(summary_parts)
        claim.claim_status = ClaimStatus.REVIEW if claim.files else ClaimStatus.DRAFT
        session.commit()
        return claim.claim_status.value
    finally:
        session.close()

