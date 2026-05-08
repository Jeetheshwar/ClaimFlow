from __future__ import annotations

from io import BytesIO


def extract_pdf_text(content: bytes, max_pages: int = 5) -> str:
    text_parts: list[str] = []

    try:
        from pypdf import PdfReader

        reader = PdfReader(BytesIO(content))
        for page in reader.pages[:max_pages]:
            page_text = page.extract_text() or ""
            if page_text.strip():
                text_parts.append(page_text.strip())
    except Exception:
        text_parts = []

    joined = "\n\n".join(text_parts).strip()
    if len(joined) > 200:
        return joined

    try:
        import pytesseract
        from pdf2image import convert_from_bytes

        images = convert_from_bytes(content, first_page=1, last_page=max_pages)
        ocr_text = [pytesseract.image_to_string(image).strip() for image in images]
        return "\n\n".join(part for part in ocr_text if part).strip()
    except Exception:
        return joined or "No machine-readable or OCR text could be extracted."

