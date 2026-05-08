"""Initial ClaimFlow schema.

Revision ID: 0001_initial
Revises:
Create Date: 2026-05-04
"""

from __future__ import annotations

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0001_initial"
down_revision: str | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


claim_status = postgresql.ENUM(
    "draft", "processing", "review", "complete", name="claim_status", create_type=False
)
file_type = postgresql.ENUM(
    "damage_photo",
    "police_report",
    "medical_record",
    "estimate",
    "other",
    name="file_type",
    create_type=False,
)
file_processing_status = postgresql.ENUM(
    "pending", "processing", "completed", "failed", name="file_processing_status", create_type=False
)
repair_decision = postgresql.ENUM(
    "repair", "replace", "inspect_further", name="repair_decision", create_type=False
)


def upgrade() -> None:
    bind = op.get_bind()
    claim_status.create(bind, checkfirst=True)
    file_type.create(bind, checkfirst=True)
    file_processing_status.create(bind, checkfirst=True)
    repair_decision.create(bind, checkfirst=True)

    op.create_table(
        "users",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("email", sa.String(length=320), nullable=False),
        sa.Column("hashed_password", sa.String(length=1024), nullable=False),
        sa.Column("is_active", sa.Boolean(), server_default=sa.text("true"), nullable=False),
        sa.Column("is_superuser", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column("is_verified", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column("first_name", sa.String(length=100), nullable=True),
        sa.Column("last_name", sa.String(length=100), nullable=True),
        sa.Column("company_name", sa.String(length=255), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_users_email", "users", ["email"], unique=True)

    op.create_table(
        "claims",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("claim_number", sa.String(length=100), nullable=False),
        sa.Column("insured_name", sa.String(length=255), nullable=False),
        sa.Column("date_of_loss", sa.Date(), nullable=True),
        sa.Column("policy_number", sa.String(length=100), nullable=True),
        sa.Column("vehicle_year", sa.Integer(), nullable=True),
        sa.Column("vehicle_make", sa.String(length=100), nullable=True),
        sa.Column("vehicle_model", sa.String(length=100), nullable=True),
        sa.Column("vehicle_vin", sa.String(length=50), nullable=True),
        sa.Column("claim_status", claim_status, server_default="draft", nullable=False),
        sa.Column("ai_summary", sa.Text(), nullable=True),
        sa.Column("total_estimated_cost", sa.Numeric(10, 2), nullable=True),
        sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_claims_claim_number", "claims", ["claim_number"], unique=False)
    op.create_index("ix_claims_user_id", "claims", ["user_id"], unique=False)

    op.create_table(
        "claim_files",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("claim_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("file_name", sa.String(length=500), nullable=False),
        sa.Column("file_type", file_type, server_default="other", nullable=False),
        sa.Column("s3_key", sa.String(length=1000), nullable=False),
        sa.Column("mime_type", sa.String(length=100), nullable=True),
        sa.Column("file_size", sa.Integer(), nullable=True),
        sa.Column("processing_status", file_processing_status, server_default="pending", nullable=False),
        sa.Column("extracted_text", sa.Text(), nullable=True),
        sa.Column("ai_analysis", postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(["claim_id"], ["claims.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_claim_files_claim_id", "claim_files", ["claim_id"], unique=False)
    op.create_index("ix_claim_files_processing_status", "claim_files", ["processing_status"], unique=False)

    op.create_table(
        "damage_assessments",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("claim_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("claim_file_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("damaged_area", sa.String(length=100), nullable=False),
        sa.Column("damage_type", sa.String(length=100), nullable=False),
        sa.Column("severity_score", sa.Integer(), nullable=False),
        sa.Column("damage_description", sa.Text(), nullable=True),
        sa.Column("repair_or_replace", repair_decision, nullable=False),
        sa.Column("estimated_cost", sa.Numeric(10, 2), nullable=True),
        sa.Column("confidence_score", sa.Numeric(3, 2), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(["claim_file_id"], ["claim_files.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["claim_id"], ["claims.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_damage_assessments_claim_file_id", "damage_assessments", ["claim_file_id"])
    op.create_index("ix_damage_assessments_claim_id", "damage_assessments", ["claim_id"])


def downgrade() -> None:
    op.drop_index("ix_damage_assessments_claim_id", table_name="damage_assessments")
    op.drop_index("ix_damage_assessments_claim_file_id", table_name="damage_assessments")
    op.drop_table("damage_assessments")
    op.drop_index("ix_claim_files_processing_status", table_name="claim_files")
    op.drop_index("ix_claim_files_claim_id", table_name="claim_files")
    op.drop_table("claim_files")
    op.drop_index("ix_claims_user_id", table_name="claims")
    op.drop_index("ix_claims_claim_number", table_name="claims")
    op.drop_table("claims")
    op.drop_index("ix_users_email", table_name="users")
    op.drop_table("users")

    bind = op.get_bind()
    repair_decision.drop(bind, checkfirst=True)
    file_processing_status.drop(bind, checkfirst=True)
    file_type.drop(bind, checkfirst=True)
    claim_status.drop(bind, checkfirst=True)
