from __future__ import annotations

from app.models.claim import Claim
from app.schemas.claim import ClaimDetail, ClaimFileRead


def claim_file_response(file) -> ClaimFileRead:
    payload = ClaimFileRead.model_validate(file)
    payload.download_url = f"/claims/{file.claim_id}/files/{file.id}/content"
    return payload


def claim_detail_response(claim: Claim) -> ClaimDetail:
    payload = ClaimDetail.model_validate(claim)
    payload.files = [claim_file_response(file) for file in claim.files]
    return payload

