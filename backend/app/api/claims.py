from __future__ import annotations

import uuid
from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.api.auth import current_active_user
from app.core.database import get_async_session
from app.models.claim import Claim, ClaimFile, ClaimStatus, FileProcessingStatus
from app.models.user import User
from app.schemas.claim import ClaimCreate, ClaimDetail, ClaimListResponse, ClaimRead, ClaimUpdate
from app.services.serializers import claim_detail_response
from app.workers.tasks import process_claim_file

router = APIRouter(prefix="/claims", tags=["claims"])


async def get_owned_claim(
    claim_id: uuid.UUID,
    session: AsyncSession,
    user: User,
    include_related: bool = False,
) -> Claim:
    stmt = select(Claim).where(
        Claim.id == claim_id,
        Claim.user_id == user.id,
        Claim.deleted_at.is_(None),
    )
    if include_related:
        stmt = stmt.options(selectinload(Claim.files), selectinload(Claim.damage_assessments))
    claim = (await session.execute(stmt)).scalar_one_or_none()
    if claim is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Claim not found")
    return claim


@router.get("", response_model=ClaimListResponse)
async def list_claims(
    status_filter: ClaimStatus | None = Query(default=None, alias="status"),
    limit: int = Query(default=25, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    session: AsyncSession = Depends(get_async_session),
    user: User = Depends(current_active_user),
) -> ClaimListResponse:
    filters = [Claim.user_id == user.id, Claim.deleted_at.is_(None)]
    if status_filter is not None:
        filters.append(Claim.claim_status == status_filter)

    total = (
        await session.execute(select(func.count()).select_from(Claim).where(*filters))
    ).scalar_one()
    rows = (
        await session.execute(
            select(Claim)
            .where(*filters)
            .order_by(Claim.updated_at.desc())
            .offset(offset)
            .limit(limit)
        )
    ).scalars()
    return ClaimListResponse(
        items=[ClaimRead.model_validate(row) for row in rows],
        total=total,
        limit=limit,
        offset=offset,
    )


@router.post("", response_model=ClaimRead, status_code=status.HTTP_201_CREATED)
async def create_claim(
    payload: ClaimCreate,
    session: AsyncSession = Depends(get_async_session),
    user: User = Depends(current_active_user),
) -> ClaimRead:
    claim = Claim(user_id=user.id, **payload.model_dump())
    session.add(claim)
    await session.commit()
    await session.refresh(claim)
    return ClaimRead.model_validate(claim)


@router.get("/{claim_id}", response_model=ClaimDetail)
async def get_claim(
    claim_id: uuid.UUID,
    session: AsyncSession = Depends(get_async_session),
    user: User = Depends(current_active_user),
) -> ClaimDetail:
    claim = await get_owned_claim(claim_id, session, user, include_related=True)
    return claim_detail_response(claim)


@router.put("/{claim_id}", response_model=ClaimDetail)
async def update_claim(
    claim_id: uuid.UUID,
    payload: ClaimUpdate,
    session: AsyncSession = Depends(get_async_session),
    user: User = Depends(current_active_user),
) -> ClaimDetail:
    claim = await get_owned_claim(claim_id, session, user, include_related=True)
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(claim, key, value)
    await session.commit()
    claim = await get_owned_claim(claim_id, session, user, include_related=True)
    return claim_detail_response(claim)


@router.delete("/{claim_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_claim(
    claim_id: uuid.UUID,
    session: AsyncSession = Depends(get_async_session),
    user: User = Depends(current_active_user),
) -> None:
    claim = await get_owned_claim(claim_id, session, user)
    claim.deleted_at = datetime.now(UTC)
    await session.commit()


@router.post("/{claim_id}/submit-for-processing", response_model=ClaimDetail)
async def submit_for_processing(
    claim_id: uuid.UUID,
    session: AsyncSession = Depends(get_async_session),
    user: User = Depends(current_active_user),
) -> ClaimDetail:
    claim = await get_owned_claim(claim_id, session, user, include_related=True)
    queueable_files = [
        file
        for file in claim.files
        if file.processing_status in {FileProcessingStatus.PENDING, FileProcessingStatus.FAILED}
    ]
    if not queueable_files:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="No pending or failed files are available for processing",
        )

    claim.claim_status = ClaimStatus.PROCESSING
    for claim_file in queueable_files:
        claim_file.processing_status = FileProcessingStatus.PENDING
    await session.commit()

    for claim_file in queueable_files:
        process_claim_file.delay(str(claim_file.id), str(user.id))

    claim = await get_owned_claim(claim_id, session, user, include_related=True)
    return claim_detail_response(claim)
