from __future__ import annotations

import mimetypes
import re
import uuid

import anyio
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from fastapi.responses import Response
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.auth import current_active_user
from app.api.claims import get_owned_claim
from app.core.database import get_async_session
from app.models.claim import ClaimFile, FileType
from app.models.user import User
from app.schemas.claim import ClaimFileRead
from app.services.serializers import claim_file_response
from app.services.storage import storage
from app.workers.tasks import process_claim_file

router = APIRouter(prefix="/claims/{claim_id}", tags=["files"])

IMAGE_MIME_TYPES = {"image/jpeg", "image/png", "image/heic", "image/heif"}
PDF_MIME_TYPES = {"application/pdf"}
MAX_IMAGE_BYTES = 10 * 1024 * 1024
MAX_PDF_BYTES = 50 * 1024 * 1024


def _safe_filename(filename: str) -> str:
    cleaned = re.sub(r"[^A-Za-z0-9._-]+", "-", filename).strip("-")
    return cleaned or "upload"


def _detect_file_type(filename: str, mime_type: str | None) -> FileType:
    mime = (mime_type or "").lower()
    name = filename.lower()
    if mime.startswith("image/"):
        return FileType.DAMAGE_PHOTO
    if "police" in name or "crash" in name or "incident" in name:
        return FileType.POLICE_REPORT
    if "medical" in name or "injury" in name:
        return FileType.MEDICAL_RECORD
    if "estimate" in name or "repair" in name:
        return FileType.ESTIMATE
    return FileType.OTHER


def _validate_upload(filename: str, mime_type: str | None, content: bytes) -> None:
    guessed_type = mime_type or mimetypes.guess_type(filename)[0] or "application/octet-stream"
    if guessed_type in IMAGE_MIME_TYPES:
        if len(content) > MAX_IMAGE_BYTES:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"{filename} exceeds the 10MB image limit",
            )
        return
    if guessed_type in PDF_MIME_TYPES:
        if len(content) > MAX_PDF_BYTES:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"{filename} exceeds the 50MB PDF limit",
            )
        return
    raise HTTPException(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        detail=f"{filename} is not a supported upload type",
    )


@router.post("/upload", response_model=list[ClaimFileRead], status_code=status.HTTP_201_CREATED)
async def upload_claim_files(
    claim_id: uuid.UUID,
    files: list[UploadFile] = File(...),
    session: AsyncSession = Depends(get_async_session),
    user: User = Depends(current_active_user),
) -> list[ClaimFileRead]:
    claim = await get_owned_claim(claim_id, session, user)
    existing_photo_count = (
        await session.execute(
            select(func.count()).select_from(ClaimFile).where(
                ClaimFile.claim_id == claim.id,
                ClaimFile.file_type == FileType.DAMAGE_PHOTO,
            )
        )
    ).scalar_one()

    staged: list[tuple[UploadFile, bytes, str]] = []
    new_photo_count = 0
    for upload in files:
        content = await upload.read()
        mime_type = upload.content_type or mimetypes.guess_type(upload.filename or "")[0]
        _validate_upload(upload.filename or "upload", mime_type, content)
        if (mime_type or "").startswith("image/"):
            new_photo_count += 1
        staged.append((upload, content, mime_type or "application/octet-stream"))

    if existing_photo_count + new_photo_count > 20:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="A claim can include at most 20 damage photos",
        )

    created: list[ClaimFile] = []
    for upload, content, mime_type in staged:
        safe_name = _safe_filename(upload.filename or "upload")
        key = f"claims/{claim.id}/{uuid.uuid4()}-{safe_name}"
        await anyio.to_thread.run_sync(storage.upload_bytes, key, content, mime_type)
        record = ClaimFile(
            claim_id=claim.id,
            file_name=safe_name,
            file_type=_detect_file_type(safe_name, mime_type),
            s3_key=key,
            mime_type=mime_type,
            file_size=len(content),
        )
        session.add(record)
        created.append(record)

    await session.commit()
    for record in created:
        await session.refresh(record)
        process_claim_file.delay(str(record.id), str(user.id))

    return [claim_file_response(record) for record in created]


@router.get("/files/{file_id}/content")
async def get_claim_file_content(
    claim_id: uuid.UUID,
    file_id: uuid.UUID,
    session: AsyncSession = Depends(get_async_session),
    user: User = Depends(current_active_user),
) -> Response:
    await get_owned_claim(claim_id, session, user)
    claim_file = (
        await session.execute(
            select(ClaimFile).where(ClaimFile.id == file_id, ClaimFile.claim_id == claim_id)
        )
    ).scalar_one_or_none()
    if claim_file is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="File not found")
    content = await anyio.to_thread.run_sync(storage.download_bytes, claim_file.s3_key)
    return Response(
        content=content,
        media_type=claim_file.mime_type or "application/octet-stream",
        headers={"Content-Disposition": f'inline; filename="{claim_file.file_name}"'},
    )


@router.delete("/files/{file_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_claim_file(
    claim_id: uuid.UUID,
    file_id: uuid.UUID,
    session: AsyncSession = Depends(get_async_session),
    user: User = Depends(current_active_user),
) -> None:
    await get_owned_claim(claim_id, session, user)
    claim_file = (
        await session.execute(
            select(ClaimFile).where(ClaimFile.id == file_id, ClaimFile.claim_id == claim_id)
        )
    ).scalar_one_or_none()
    if claim_file is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="File not found")
    await anyio.to_thread.run_sync(storage.delete, claim_file.s3_key)
    await session.delete(claim_file)
    await session.commit()

