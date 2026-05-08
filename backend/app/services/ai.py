from __future__ import annotations

import base64
import json
from io import BytesIO

from openai import OpenAI
from PIL import Image
from pydantic import ValidationError

from app.core.config import get_settings
from app.schemas.ai import DamagePhotoAnalysis, DocumentAnalysis

DAMAGE_PHOTO_PROMPT = """You are an expert auto insurance adjuster AI. Analyze this vehicle damage photo and return ONLY a JSON object with this exact structure:
{
"damaged_areas": [
{
"area": "specific panel/part name (e.g., front_bumper, driver_rear_door, hood)",
"damage_type": "dent|scratch|crack|tear|total_loss|paint_damage",
"severity_score": 1-5,
"description": "detailed visual description of damage",
"repair_or_replace": "repair|replace|inspect_further",
"estimated_cost_usd": numeric estimate or null,
"confidence": 0.0-1.0
}
],
"overall_assessment": "brief summary of visible damage",
"safety_concerns": ["list any visible safety issues"],
"pre_existing_damage": "assessment of whether damage appears fresh or pre-existing"
}
Rules:
severity_score: 1=cosmetic/minor, 3=moderate/functional, 5=severe/structural/total loss
If multiple areas damaged, include all in damaged_areas array
If no damage visible, return empty damaged_areas and explain why
Be conservative: if uncertain, lower confidence score and suggest "inspect_further"
"""

DOCUMENT_PROMPT = """Extract structured information from this insurance document. Return JSON:
{
"document_type": "police_report|medical_record|repair_estimate|unknown",
"key_facts": {
"date_of_incident": "YYYY-MM-DD or null",
"location": "string or null",
"parties_involved": ["names"],
"injuries_reported": ["description or none"],
"witnesses": ["names or none"],
"officer_name": "string or null",
"report_number": "string or null"
},
"summary": "2-3 sentence summary",
"relevance_to_claim": "high|medium|low",
"flags": ["any red flags or inconsistencies"]
}
"""


def _register_heif() -> None:
    try:
        from pillow_heif import register_heif_opener

        register_heif_opener()
    except Exception:
        return


def _extract_json_object(raw: str) -> dict:
    cleaned = raw.strip()
    if cleaned.startswith("```"):
        cleaned = cleaned.strip("`")
        cleaned = cleaned.removeprefix("json").strip()
    start = cleaned.find("{")
    end = cleaned.rfind("}")
    if start == -1 or end == -1:
        raise ValueError("AI response did not contain a JSON object")
    return json.loads(cleaned[start : end + 1])


def _prepare_image_data_url(content: bytes, mime_type: str | None) -> str:
    _register_heif()
    image = Image.open(BytesIO(content))
    image.thumbnail((2048, 2048))
    output = BytesIO()
    image.convert("RGB").save(output, format="JPEG", quality=88, optimize=True)
    encoded = base64.b64encode(output.getvalue()).decode("ascii")
    return f"data:image/jpeg;base64,{encoded}"


def _manual_damage_fallback() -> DamagePhotoAnalysis:
    return DamagePhotoAnalysis(
        damaged_areas=[
            {
                "area": "unknown_visible_area",
                "damage_type": "dent",
                "severity_score": 2,
                "description": "Moondream API key is not configured. Manual adjuster review is required.",
                "repair_or_replace": "inspect_further",
                "estimated_cost_usd": None,
                "confidence": 0.2,
            }
        ],
        overall_assessment="AI vision analysis is pending configuration. Review the uploaded image manually.",
        safety_concerns=[],
        pre_existing_damage="Unable to determine without AI analysis.",
    )


def _manual_document_fallback(text: str) -> DocumentAnalysis:
    first_sentences = " ".join(text.split()[:80]) if text else "No text could be extracted."
    return DocumentAnalysis(
        document_type="unknown",
        key_facts={},
        summary=f"Moondream API key is not configured. Extracted text preview: {first_sentences}",
        relevance_to_claim="medium",
        flags=["manual_review_required"],
    )


def analyze_damage_photo(content: bytes, mime_type: str | None) -> DamagePhotoAnalysis:
    settings = get_settings()
    if not settings.moondream_api_key:
        return _manual_damage_fallback()

    image_url = _prepare_image_data_url(content, mime_type)
    client = OpenAI(base_url="https://api.moondream.ai/v1", api_key=settings.moondream_api_key)
    response = client.chat.completions.create(
        model=settings.moondream_model,
        messages=[
            {"role": "system", "content": "Return only valid JSON. Do not include markdown."},
            {
                "role": "user",
                "content": [
                    {"type": "text", "text": DAMAGE_PHOTO_PROMPT},
                    {"type": "image_url", "image_url": {"url": image_url}},
                ],
            },
        ],
    )
    raw = response.choices[0].message.content or "{}"
    try:
        return DamagePhotoAnalysis.model_validate(_extract_json_object(raw))
    except (ValidationError, ValueError, json.JSONDecodeError) as exc:
        raise ValueError(f"Invalid damage analysis response: {exc}") from exc


def extract_document_info(text: str) -> DocumentAnalysis:
    settings = get_settings()
    if not settings.moondream_api_key:
        return _manual_document_fallback(text)

    client = OpenAI(base_url="https://api.moondream.ai/v1", api_key=settings.moondream_api_key)
    response = client.chat.completions.create(
        model=settings.moondream_model,
        messages=[
            {"role": "system", "content": "Return only valid JSON. Do not include markdown."},
            {"role": "user", "content": f"{DOCUMENT_PROMPT}\n\nDocument text:\n{text[:12000]}"},
        ],
    )
    raw = response.choices[0].message.content or "{}"
    try:
        return DocumentAnalysis.model_validate(_extract_json_object(raw))
    except (ValidationError, ValueError, json.JSONDecodeError) as exc:
        raise ValueError(f"Invalid document analysis response: {exc}") from exc

