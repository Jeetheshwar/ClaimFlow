from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, Request
from fastapi_users import BaseUserManager, FastAPIUsers, UUIDIDMixin
from fastapi_users.authentication import AuthenticationBackend, BearerTransport, JWTStrategy
from fastapi_users.db import SQLAlchemyUserDatabase
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.database import get_async_session
from app.models.user import User
from app.schemas.user import UserCreate, UserRead, UserUpdate

settings = get_settings()


async def get_user_db(session: AsyncSession = Depends(get_async_session)):
    yield SQLAlchemyUserDatabase(session, User)


class UserManager(UUIDIDMixin, BaseUserManager[User, uuid.UUID]):
    reset_password_token_secret = settings.secret_key
    verification_token_secret = settings.secret_key

    async def on_after_register(self, user: User, request: Request | None = None) -> None:
        from app.models.claim import Claim, ClaimStatus, ClaimFile, FileType, FileProcessingStatus, DamageAssessment, RepairDecision
        from datetime import datetime, UTC, timedelta
        from decimal import Decimal

        date_of_loss = (datetime.now(UTC) - timedelta(days=3)).date()

        claim = Claim(
            user_id=user.id,
            claim_number="DEMO-2026-001",
            insured_name="Jane Smith",
            date_of_loss=date_of_loss,
            vehicle_year=2023,
            vehicle_make="Toyota",
            vehicle_model="Camry",
            claim_status=ClaimStatus.REVIEW,
            total_estimated_cost=Decimal("3450.00"),
            ai_summary="AI detected damage to the front bumper and driver side door. Recommend repair and partial replacement."
        )
        self.user_db.session.add(claim)
        await self.user_db.session.flush()

        file1 = ClaimFile(
            claim_id=claim.id,
            file_name="front_bumper_damage.jpg",
            file_type=FileType.DAMAGE_PHOTO,
            mime_type="image/jpeg",
            processing_status=FileProcessingStatus.COMPLETED,
            download_url="https://images.unsplash.com/photo-1541348263662-e068f6284564?q=80&w=800&auto=format&fit=crop"
        )
        file2 = ClaimFile(
            claim_id=claim.id,
            file_name="driver_door_scratch.jpg",
            file_type=FileType.DAMAGE_PHOTO,
            mime_type="image/jpeg",
            processing_status=FileProcessingStatus.COMPLETED,
            download_url="https://images.unsplash.com/photo-1616455589133-cda63cbce1ce?q=80&w=800&auto=format&fit=crop"
        )
        file3 = ClaimFile(
            claim_id=claim.id,
            file_name="rear_bumper_damage.jpg",
            file_type=FileType.DAMAGE_PHOTO,
            mime_type="image/jpeg",
            processing_status=FileProcessingStatus.COMPLETED,
            download_url="https://images.unsplash.com/photo-1541348263662-e068f6284564?q=80&w=800&auto=format&fit=crop"
        )
        self.user_db.session.add_all([file1, file2, file3])
        await self.user_db.session.flush()

        assessment1 = DamageAssessment(
            claim_id=claim.id,
            claim_file_id=file1.id,
            damaged_area="front_bumper",
            damage_type="dent",
            severity_score=3,
            damage_description="Significant dent on the front bumper.",
            repair_or_replace=RepairDecision.REPAIR,
            estimated_cost=Decimal("850.00"),
            confidence_score=Decimal("0.91")
        )
        assessment2 = DamageAssessment(
            claim_id=claim.id,
            claim_file_id=file2.id,
            damaged_area="driver_front_door",
            damage_type="scratch",
            severity_score=2,
            damage_description="Long superficial scratch along the driver side door.",
            repair_or_replace=RepairDecision.REPAIR,
            estimated_cost=Decimal("420.00"),
            confidence_score=Decimal("0.87")
        )
        self.user_db.session.add_all([assessment1, assessment2])
        await self.user_db.session.commit()


async def get_user_manager(user_db=Depends(get_user_db)):
    yield UserManager(user_db)


bearer_transport = BearerTransport(tokenUrl="/auth/login")


def get_jwt_strategy() -> JWTStrategy:
    return JWTStrategy(secret=settings.secret_key, lifetime_seconds=settings.access_token_lifetime_seconds)


auth_backend = AuthenticationBackend(
    name="jwt",
    transport=bearer_transport,
    get_strategy=get_jwt_strategy,
)

fastapi_users = FastAPIUsers[User, uuid.UUID](get_user_manager, [auth_backend])
current_active_user = fastapi_users.current_user(active=True)

router = APIRouter()
router.include_router(fastapi_users.get_auth_router(auth_backend), tags=["auth"])
router.include_router(fastapi_users.get_register_router(UserRead, UserCreate), tags=["auth"])
router.include_router(fastapi_users.get_reset_password_router(), tags=["auth"])
router.include_router(fastapi_users.get_users_router(UserRead, UserUpdate), tags=["auth"])

