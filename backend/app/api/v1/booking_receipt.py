"""
SpaceLoop Booking Receipt & Escrow Settlement PDF Builder.
Generates an in-memory PDF receipt using ReportLab (no temp files written to disk).
"""
import io
from datetime import datetime
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    HRFlowable,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

from config import Config

ACCENT = colors.HexColor("#C25E1A")
DARK = colors.HexColor("#1C1917")
MUTED = colors.HexColor("#57534E")
LIGHT_BG = colors.HexColor("#FEF4EC")
ROW_ALT = colors.HexColor("#F7F5F2")
BORDER = colors.HexColor("#E7E3DC")


def _safe(value, fallback: str = "-") -> str:
    if value is None or str(value).strip() == "":
        return fallback
    return escape(str(value).strip())


def compute_booking_breakdown(booking) -> dict:
    """Canonical booking fee & payout calculation (excludes refundable escrow deposit)."""
    fee_rate = float(getattr(Config, "PLATFORM_FEE_RATE", 0.05))
    total_price = max(0.0, float(booking.total_price or 0.0))
    escrow_deposit = max(
        0.0,
        100.0 if booking.escrow_deposit_amount is None else float(booking.escrow_deposit_amount),
    )

    if booking.platform_fee_amount and float(booking.platform_fee_amount) > 0:
        platform_fee = round(float(booking.platform_fee_amount), 2)
        if booking.net_payout_amount and float(booking.net_payout_amount) > 0:
            rental_subtotal = round(float(booking.net_payout_amount), 2)
        else:
            rental_subtotal = round(max(0.0, total_price - escrow_deposit - platform_fee), 2)
    else:
        space_portion = max(0.0, total_price - escrow_deposit)
        rental_subtotal = round(space_portion / (1.0 + fee_rate), 2)
        platform_fee = round(space_portion - rental_subtotal, 2)

    if booking.status == "cancelled":
        refund_amount = round(max(0.0, total_price - platform_fee), 2)
        net_host_payout = 0.0
    else:
        refund_amount = escrow_deposit if booking.escrow_status in ("released", "refunded") else 0.0
        net_host_payout = rental_subtotal

    return {
        "fee_rate_pct": round(fee_rate * 100, 1),
        "total_price": round(total_price, 2),
        "escrow_deposit": round(escrow_deposit, 2),
        "rental_subtotal": round(rental_subtotal, 2),
        "platform_fee": round(platform_fee, 2),
        "net_host_payout": round(net_host_payout, 2),
        "refund_amount": round(refund_amount, 2),
    }


def build_booking_receipt_pdf(booking) -> io.BytesIO:
    """Render an itemized SpaceLoop booking receipt & escrow settlement PDF in memory."""
    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=A4,
        leftMargin=16 * mm,
        rightMargin=16 * mm,
        topMargin=14 * mm,
        bottomMargin=14 * mm,
        title=f"SpaceLoop Receipt SL-{booking.id:05d}",
    )

    styles = getSampleStyleSheet()
    title_st = ParagraphStyle("SLTitle", parent=styles["Title"], fontName="Helvetica-Bold", fontSize=18, textColor=DARK, alignment=0, spaceAfter=2)
    sub_st = ParagraphStyle("SLSub", parent=styles["Normal"], fontName="Helvetica", fontSize=9, textColor=MUTED, spaceAfter=8)
    h2_st = ParagraphStyle("SLH2", parent=styles["Heading2"], fontName="Helvetica-Bold", fontSize=11, textColor=ACCENT, spaceBefore=10, spaceAfter=4)
    cell_st = ParagraphStyle("SLCell", parent=styles["Normal"], fontName="Helvetica", fontSize=8.6, leading=11.5, textColor=DARK)
    cell_b = ParagraphStyle("SLCellB", parent=cell_st, fontName="Helvetica-Bold")
    cell_r = ParagraphStyle("SLCellR", parent=cell_st, alignment=2)
    cell_rb = ParagraphStyle("SLCellRB", parent=cell_b, alignment=2)
    th_st = ParagraphStyle("SLTH", parent=cell_b, textColor=colors.white)
    th_r = ParagraphStyle("SLTHR", parent=th_st, alignment=2)
    note_st = ParagraphStyle("SLNote", parent=cell_st, fontSize=7.8, leading=10.5, textColor=MUTED)

    money = compute_booking_breakdown(booking)
    space = booking.space
    owner = space.owner if space else None
    renter = booking.renter
    issued_at = datetime.utcnow().strftime("%d %b %Y, %H:%M UTC")
    start_str = booking.start_time.strftime("%d %b %Y, %I:%M %p") if booking.start_time else "-"
    end_str = booking.end_time.strftime("%d %b %Y, %I:%M %p") if booking.end_time else "-"
    status_label = str(booking.status or "confirmed").upper()
    escrow_label = str(booking.escrow_status or "held").upper()

    story = [
        Paragraph("SpaceLoop — Booking &amp; Escrow Receipt", title_st),
        Paragraph(f"Receipt Ref: SL-{booking.id:05d}  |  Issued: {issued_at}  |  Status: {escape(status_label)}", sub_st),
        HRFlowable(width="100%", thickness=1.5, color=ACCENT, spaceAfter=8),
    ]

    summary_rows = [
        [Paragraph("<b>Space</b>", cell_st), Paragraph(_safe(space.title if space else f"Space #{booking.space_id}"), cell_b),
         Paragraph("<b>Escrow Status</b>", cell_st), Paragraph(escape(escrow_label), cell_b)],
        [Paragraph("<b>Location</b>", cell_st), Paragraph(_safe((space.address or space.city) if space else "-"), cell_st),
         Paragraph("<b>Session State</b>", cell_st), Paragraph(_safe(str(booking.session_state or "-").replace("_", " ").upper()), cell_st)],
        [Paragraph("<b>Seeker</b>", cell_st), Paragraph(_safe(renter.name if renter else "Verified Seeker"), cell_st),
         Paragraph("<b>Host</b>", cell_st), Paragraph(_safe(owner.name if owner else "Verified Host"), cell_st)],
        [Paragraph("<b>Check-in Window</b>", cell_st), Paragraph(escape(start_str), cell_st),
         Paragraph("<b>Check-out Window</b>", cell_st), Paragraph(escape(end_str), cell_st)],
        [Paragraph("<b>Duration</b>", cell_st), Paragraph(f"{float(booking.hours_booked or 0):.1f} hrs", cell_st),
         Paragraph("<b>Purpose</b>", cell_st), Paragraph(_safe(booking.intended_purpose), cell_st)],
    ]
    summary_tbl = Table(summary_rows, colWidths=[31 * mm, 59 * mm, 33 * mm, 55 * mm])
    summary_tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), LIGHT_BG),
        ("BOX", (0, 0), (-1, -1), 0.7, ACCENT),
        ("INNERGRID", (0, 0), (-1, -1), 0.3, BORDER),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 5.5),
        ("RIGHTPADDING", (0, 0), (-1, -1), 5.5),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
    ]))
    story.append(summary_tbl)

    story.append(Paragraph("Itemized Pricing &amp; Escrow Breakdown", h2_st))
    price_rows = [
        [Paragraph("Line Item", th_st), Paragraph("Details", th_st), Paragraph("Amount (INR)", th_r)],
        [
            Paragraph("Hourly Rental Subtotal", cell_st),
            Paragraph(f"{float(booking.hours_booked or 0):.1f} hrs micro-license usage", cell_st),
            Paragraph(f"Rs. {money['rental_subtotal']:.2f}", cell_r),
        ],
        [
            Paragraph(f"SpaceLoop Platform Fee ({money['fee_rate_pct']:g}%)", cell_st),
            Paragraph("Charged on rental subtotal only (deposit excluded)", cell_st),
            Paragraph(f"Rs. {money['platform_fee']:.2f}", cell_r),
        ],
        [
            Paragraph("Refundable UPI Micro-Escrow Hold", cell_st),
            Paragraph(f"Flat refundable deposit (current status: {escape(escrow_label)})", cell_st),
            Paragraph(f"Rs. {money['escrow_deposit']:.2f}", cell_r),
        ],
        [
            Paragraph("Total Amount Charged", cell_b),
            Paragraph("Rental + Platform Fee + Refundable Escrow", cell_b),
            Paragraph(f"Rs. {money['total_price']:.2f}", cell_rb),
        ],
    ]
    if booking.status == "cancelled":
        price_rows.append([
            Paragraph("Cancellation Refund (Seeker)", cell_b),
            Paragraph("Rental subtotal + deposit returned (platform fee retained)", cell_st),
            Paragraph(f"Rs. {money['refund_amount']:.2f}", cell_rb),
        ])
    else:
        price_rows.append([
            Paragraph("Host Net Payout", cell_b),
            Paragraph("100% of rental subtotal (95% of space charges)", cell_st),
            Paragraph(f"Rs. {money['net_host_payout']:.2f}", cell_rb),
        ])
        if money["refund_amount"] > 0:
            price_rows.append([
                Paragraph("Escrow Deposit Returned", cell_b),
                Paragraph("Released after condition verification", cell_st),
                Paragraph(f"Rs. {money['refund_amount']:.2f}", cell_rb),
            ])

    price_tbl = Table(price_rows, colWidths=[58 * mm, 84 * mm, 36 * mm], repeatRows=1)
    p_cmds = [
        ("BACKGROUND", (0, 0), (-1, 0), DARK),
        ("GRID", (0, 0), (-1, -1), 0.35, BORDER),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ("BACKGROUND", (0, 4), (-1, 4), LIGHT_BG),
    ]
    for i in range(1, len(price_rows)):
        if i % 2 == 0 and i != 4:
            p_cmds.append(("BACKGROUND", (0, i), (-1, i), ROW_ALT))
    price_tbl.setStyle(TableStyle(p_cmds))
    story.append(price_tbl)

    story.append(Paragraph("Verification &amp; License Notice", h2_st))
    match_score = round(float(booking.condition_match_score), 1) if booking.condition_match_score is not None else 100.0
    verif_rows = [
        [Paragraph("<b>Condition Match Score</b>", cell_st), Paragraph(f"{match_score:.1f}%", cell_st),
         Paragraph("<b>Electrical Check</b>", cell_st), Paragraph("OFF / Cleared" if booking.fans_lights_cleared is not False else "Review Flagged", cell_st)],
        [Paragraph("<b>Legal Instrument</b>", cell_st), Paragraph("Section 52 Revocable Micro-License", cell_st),
         Paragraph("<b>Punctuality Score</b>", cell_st), Paragraph(f"{float(booking.objective_punctuality_score or 100.0):.1f}%", cell_st)],
    ]
    verif_tbl = Table(verif_rows, colWidths=[40 * mm, 50 * mm, 36 * mm, 52 * mm])
    verif_tbl.setStyle(TableStyle([
        ("GRID", (0, 0), (-1, -1), 0.35, BORDER),
        ("BACKGROUND", (0, 0), (-1, -1), ROW_ALT),
        ("LEFTPADDING", (0, 0), (-1, -1), 5.5),
        ("RIGHTPADDING", (0, 0), (-1, -1), 5.5),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
    ]))
    story.append(verif_tbl)

    story.append(Spacer(1, 10))
    story.append(HRFlowable(width="100%", thickness=0.5, color=BORDER, spaceAfter=5))
    story.append(Paragraph(
        "<b>Prototype Notice:</b> This receipt reflects SpaceLoop's recorded booking and escrow state. "
        "In this prototype deployment, UPI micro-escrow holds and refunds operate through simulated payment adapters "
        "rather than live NPCI bank settlement. Issued under a revocable temporary micro-license (Section 52, Indian Easements Act, 1882) — "
        "this does not create a tenancy or lease interest.",
        note_st,
    ))

    doc.build(story)
    buf.seek(0)
    return buf
