from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends
from fastapi.responses import Response
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.auth import current_active_user
from app.api.claims import get_owned_claim
from app.core.database import get_async_session
from app.models.user import User
from app.services.export import claim_to_csv, claim_to_pdf_bytes

router = APIRouter(prefix="/claims/{claim_id}/export", tags=["export"])


@router.get("/csv")
async def export_claim_csv(
    claim_id: uuid.UUID,
    session: AsyncSession = Depends(get_async_session),
    user: User = Depends(current_active_user),
) -> Response:
    claim = await get_owned_claim(claim_id, session, user, include_related=True)
    csv_text = claim_to_csv(claim)
    return Response(
        content=csv_text,
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{claim.claim_number}.csv"'},
    )


@router.get("/pdf")
async def export_claim_pdf(
    claim_id: uuid.UUID,
    session: AsyncSession = Depends(get_async_session),
    user: User = Depends(current_active_user),
) -> Response:
    claim = await get_owned_claim(claim_id, session, user, include_related=True)
    pdf = claim_to_pdf_bytes(claim)
    return Response(
        content=pdf,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{claim.claim_number}.pdf"'},
    )

