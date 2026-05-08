from __future__ import annotations

from datetime import UTC, datetime

from fastapi import APIRouter, Depends
from sqlalchemy import and_, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.auth import current_active_user
from app.core.database import get_async_session
from app.models.claim import Claim, ClaimStatus, ClaimFile, FileProcessingStatus
from app.models.user import User
from app.schemas.claim import DashboardStats

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/stats", response_model=DashboardStats)
async def get_dashboard_stats(
    session: AsyncSession = Depends(get_async_session),
    user: User = Depends(current_active_user),
) -> DashboardStats:
    base_filters = [Claim.user_id == user.id, Claim.deleted_at.is_(None)]
    month_start = datetime.now(UTC).replace(day=1, hour=0, minute=0, second=0, microsecond=0)

    async def count_where(*extra) -> int:
        return (
            await session.execute(select(func.count()).select_from(Claim).where(*base_filters, *extra))
        ).scalar_one()

    avg_minutes = (
        await session.execute(
            select(func.extract("epoch", func.avg(Claim.updated_at - Claim.created_at)) / 60).where(
                *base_filters,
                Claim.claim_status.in_([ClaimStatus.REVIEW, ClaimStatus.COMPLETE]),
            )
        )
    ).scalar_one_or_none()

    est_value = (
        await session.execute(
            select(func.sum(Claim.total_estimated_cost)).where(
                *base_filters, Claim.claim_status != ClaimStatus.COMPLETE
            )
        )
    ).scalar_one_or_none()

    from datetime import timedelta
    twenty_four_hours_ago = datetime.now(UTC) - timedelta(hours=24)
    processed_files = (
        await session.execute(
            select(func.count()).select_from(ClaimFile).join(Claim).where(
                *base_filters,
                ClaimFile.processing_status == FileProcessingStatus.COMPLETED,
                ClaimFile.updated_at >= twenty_four_hours_ago
            )
        )
    ).scalar_one()

    return DashboardStats(
        total_claims=await count_where(),
        processing_claims=await count_where(Claim.claim_status == ClaimStatus.PROCESSING),
        review_claims=await count_where(Claim.claim_status == ClaimStatus.REVIEW),
        complete_claims=await count_where(Claim.claim_status == ClaimStatus.COMPLETE),
        completed_this_month=await count_where(
            and_(Claim.claim_status == ClaimStatus.COMPLETE, Claim.updated_at >= month_start)
        ),
        avg_processing_minutes=float(avg_minutes) if avg_minutes is not None else None,
        est_value_pipeline=est_value,
        processed_today=processed_files,
    )
