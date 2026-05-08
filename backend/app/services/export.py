from __future__ import annotations

import csv
from decimal import Decimal
from html import escape
from io import StringIO

from app.models.claim import Claim


def _money(value: Decimal | None) -> str:
    if value is None:
        return ""
    return f"${float(value):,.2f}"


def claim_to_csv(claim: Claim) -> str:
    output = StringIO()
    writer = csv.writer(output)
    writer.writerow(["Claim Number", claim.claim_number])
    writer.writerow(["Insured Name", claim.insured_name])
    writer.writerow(["Date of Loss", claim.date_of_loss or ""])
    writer.writerow(["Policy Number", claim.policy_number or ""])
    writer.writerow(["Vehicle", " ".join(str(part) for part in [claim.vehicle_year, claim.vehicle_make, claim.vehicle_model] if part)])
    writer.writerow(["VIN", claim.vehicle_vin or ""])
    writer.writerow(["Status", claim.claim_status.value])
    writer.writerow(["AI Summary", claim.ai_summary or ""])
    writer.writerow(["Total Estimated Cost", claim.total_estimated_cost or ""])
    writer.writerow([])
    writer.writerow(
        [
            "Damaged Area",
            "Damage Type",
            "Severity",
            "Repair/Replace",
            "Estimated Cost",
            "Confidence",
            "Description",
        ]
    )
    for assessment in claim.damage_assessments:
        writer.writerow(
            [
                assessment.damaged_area,
                assessment.damage_type,
                assessment.severity_score,
                assessment.repair_or_replace.value,
                assessment.estimated_cost or "",
                assessment.confidence_score or "",
                assessment.damage_description or "",
            ]
        )
    writer.writerow([])
    writer.writerow(["Files"])
    writer.writerow(["File Name", "Type", "Processing Status"])
    for claim_file in claim.files:
        writer.writerow([claim_file.file_name, claim_file.file_type.value, claim_file.processing_status.value])
    return output.getvalue()


def claim_to_pdf_bytes(claim: Claim) -> bytes:
    from weasyprint import HTML

    damage_rows = "\n".join(
        f"""
        <tr>
          <td>{escape(assessment.damaged_area)}</td>
          <td>{escape(assessment.damage_type)}</td>
          <td>{assessment.severity_score}</td>
          <td>{escape(assessment.repair_or_replace.value)}</td>
          <td>{escape(_money(assessment.estimated_cost))}</td>
          <td>{assessment.confidence_score or ""}</td>
          <td>{escape(assessment.damage_description or "")}</td>
        </tr>
        """
        for assessment in claim.damage_assessments
    )
    file_rows = "\n".join(
        f"""
        <tr>
          <td>{escape(claim_file.file_name)}</td>
          <td>{escape(claim_file.file_type.value)}</td>
          <td>{escape(claim_file.processing_status.value)}</td>
        </tr>
        """
        for claim_file in claim.files
    )
    html = f"""
    <!doctype html>
    <html>
      <head>
        <meta charset="utf-8" />
        <style>
          body {{ font-family: Arial, sans-serif; color: #172033; font-size: 12px; }}
          h1 {{ font-size: 24px; margin: 0 0 8px; }}
          h2 {{ font-size: 16px; margin: 24px 0 8px; }}
          .meta {{ color: #526070; margin-bottom: 18px; }}
          table {{ border-collapse: collapse; width: 100%; margin-top: 8px; }}
          th, td {{ border: 1px solid #d7dde7; padding: 7px; text-align: left; vertical-align: top; }}
          th {{ background: #f3f6fa; }}
          .summary {{ border-left: 4px solid #2563eb; padding: 8px 12px; background: #f8fbff; }}
        </style>
      </head>
      <body>
        <h1>ClaimFlow Report: {escape(claim.claim_number)}</h1>
        <div class="meta">Prepared for {escape(claim.insured_name)} | Status: {escape(claim.claim_status.value)}</div>
        <table>
          <tr><th>Insured</th><td>{escape(claim.insured_name)}</td><th>Date of Loss</th><td>{claim.date_of_loss or ""}</td></tr>
          <tr><th>Policy</th><td>{escape(claim.policy_number or "")}</td><th>VIN</th><td>{escape(claim.vehicle_vin or "")}</td></tr>
          <tr><th>Vehicle</th><td colspan="3">{escape(" ".join(str(part) for part in [claim.vehicle_year, claim.vehicle_make, claim.vehicle_model] if part))}</td></tr>
          <tr><th>Total Estimate</th><td colspan="3">{escape(_money(claim.total_estimated_cost))}</td></tr>
        </table>
        <h2>AI Summary</h2>
        <div class="summary">{escape(claim.ai_summary or "No AI summary available yet.")}</div>
        <h2>Damage Assessments</h2>
        <table>
          <thead><tr><th>Area</th><th>Type</th><th>Severity</th><th>Decision</th><th>Cost</th><th>Confidence</th><th>Description</th></tr></thead>
          <tbody>{damage_rows or '<tr><td colspan="7">No damage assessments available.</td></tr>'}</tbody>
        </table>
        <h2>Files</h2>
        <table>
          <thead><tr><th>Name</th><th>Type</th><th>Status</th></tr></thead>
          <tbody>{file_rows or '<tr><td colspan="3">No files uploaded.</td></tr>'}</tbody>
        </table>
      </body>
    </html>
    """
    return HTML(string=html).write_pdf()

