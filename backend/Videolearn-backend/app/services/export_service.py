import os
import json
import html
import re
import math
import datetime
import urllib.parse
import urllib.request
import logging
from io import BytesIO
from typing import Dict, Any, List, Optional
from PIL import Image as PILImage, ImageDraw, ImageEnhance, ImageFilter, ImageFont, ImageOps, features
import pymupdf
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import HTTPException
from fastapi.responses import Response

from reportlab.lib.pagesizes import A4
from reportlab.lib.colors import HexColor
from reportlab.lib import colors
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas as rl_canvas
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, HRFlowable, Table, TableStyle,
    KeepTogether, Preformatted, PageBreak, Image as RLImage
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.graphics.shapes import Drawing, Path, Circle, Rect, Group, Line

logger = logging.getLogger(__name__)

from app.models.video import Video
from app.models.topic import Topic
from app.models.document import Document

# =============================================================================
# CONSTANTS & METRICS
# =============================================================================
MM = 72 / 25.4
PW, PH = A4
BRAND = "YouTubeToLearn"
PRESS = "Technical Knowledge Press · First Edition"

INTERIOR_L_MARGIN = 48.0   # 17 mm (publication-grade interior margins)
INTERIOR_R_MARGIN = 48.0   # 17 mm
INTERIOR_TOP_MARGIN = 52.0  # Room for running header rule + spacing
INTERIOR_BOT_MARGIN = 50.0  # Room for running footer rule + spacing
PRINTABLE_WIDTH = PW - INTERIOR_L_MARGIN - INTERIOR_R_MARGIN  # 499.27 pt (595.27 - 96.0)

THEMES = {
    "gold":  dict(name="Midnight Gold",    bg1="#070914", bg2="#171C45", accent="#F7DF1E", accent2="#FF5A36", text="#F6F1E4", muted="#9AA0C4", ink="#0A0C1A"),
    "ember": dict(name="Vermilion Night",  bg1="#120708", bg2="#40131B", accent="#FFB627", accent2="#FF4D2E", text="#FBEFE3", muted="#C9A3A0", ink="#150809"),
    "mint":  dict(name="Emerald Terminal", bg1="#031210", bg2="#0B3D35", accent="#5CFFB0", accent2="#F7DF1E", text="#E8FFF4", muted="#8FC2B2", ink="#03100E"),
}

LANGS = {
    "tamil": ("தமிழில்", "TAMIL"),
    "hindi": ("हिंदी में", "HINDI"),
    "telugu": ("తెలుగులో", "TELUGU"),
    "malayalam": ("മലയാളത്തിൽ", "MALAYALAM"),
    "kannada": ("ಕನ್ನಡದಲ್ಲಿ", "KANNADA"),
    "bengali": ("বাংলায়", "BENGALI")
}

# =============================================================================
# FONT REGISTRATION & INDEXING
# =============================================================================
_FONT_INDEX = None
_COVER_FONTS = None


def find_font(*names):
    global _FONT_INDEX
    if _FONT_INDEX is None:
        here = os.path.dirname(os.path.abspath(__file__))
        backend_dir = os.path.dirname(os.path.dirname(here))
        dirs = [
            os.path.join(here, "fonts"),
            os.path.join(backend_dir, "fonts"),
            os.path.join(os.getcwd(), "fonts"),
            "C:/Windows/Fonts",
            "/usr/share/fonts",
            "/usr/local/share/fonts",
            os.path.expanduser("~/.fonts"),
            os.path.expanduser("~/.local/share/fonts"),
            "/Library/Fonts",
            "/System/Library/Fonts",
            os.path.expanduser("~/Library/Fonts")
        ]
        _FONT_INDEX = {}
        for d in dirs:
            for root, _, files in os.walk(d) if os.path.isdir(d) else []:
                for f in files:
                    _FONT_INDEX.setdefault(f.lower(), os.path.join(root, f))
    for n in names:
        if n.lower() in _FONT_INDEX:
            return _FONT_INDEX[n.lower()]
    return None


def register_cover_fonts():
    global _COVER_FONTS
    if _COVER_FONTS is not None:
        return _COVER_FONTS
    F = {}

    def reg(key, candidates, fallback):
        p = find_font(*candidates)
        if p:
            try:
                pdfmetrics.registerFont(TTFont(key, p))
                F[key] = key
                return
            except Exception:
                pass
        F[key] = fallback

    reg("disp_b", ["SpaceGrotesk-Bold.ttf", "segoeuib.ttf", "arialbd.ttf", "DejaVuSans-Bold.ttf"], "Helvetica-Bold")
    reg("disp", ["SpaceGrotesk-Medium.ttf", "segoeui.ttf", "arial.ttf", "DejaVuSans.ttf"], "Helvetica")
    reg("serif_i", ["Fraunces-Italic.ttf", "Fraunces-MediumItalic.ttf", "georgiai.ttf", "DejaVuSerif-Italic.ttf"], "Times-Italic")
    reg("mono", ["JetBrainsMono-Medium.ttf", "consola.ttf", "DejaVuSansMono.ttf"], "Courier")
    F["tamil_path"] = find_font("NotoSansTamil-Bold.ttf", "NotoSansTamil-Regular.ttf", "NotoSansTamil-VF.ttf",
                                "NirmalaB.ttf", "Nirmala.ttf", "latha.ttf")
    _COVER_FONTS = F
    return F


# =============================================================================
# GEOMETRY & DRAWING HELPERS
# =============================================================================
def hex_rgb(h: str):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def text_w(s: str, font: str, size: float, cs: float = 0.0) -> float:
    return pdfmetrics.stringWidth(s, font, size) + cs * max(len(s) - 1, 0)


def draw_text(c, x: float, y: float, s: str, font: str, size: float, color, cs: float = 0.0, align: str = "left", alpha: float = 1.0) -> float:
    w = text_w(s, font, size, cs)
    if align == "right":
        x -= w
    elif align == "center":
        x -= w / 2
    t = c.beginText(x, y)
    t.setFont(font, size)
    t.setCharSpace(cs)
    t.setFillColor(HexColor(color) if isinstance(color, str) else color)
    t.textOut(s)
    c.saveState()
    c.setFillAlpha(alpha)
    c.drawText(t)
    c.restoreState()
    return w


def fill_rr(c, x: float, y: float, w: float, h: float, r: float, color: str, alpha: float = 1.0):
    c.saveState()
    c.setFillColor(HexColor(color))
    c.setFillAlpha(alpha)
    c.roundRect(x, y, w, h, r, stroke=0, fill=1)
    c.restoreState()


def stroke_rr(c, x: float, y: float, w: float, h: float, r: float, color: str, alpha: float = 1.0, lw: float = 0.75):
    c.saveState()
    c.setStrokeColor(HexColor(color))
    c.setStrokeAlpha(alpha)
    c.setLineWidth(lw)
    c.roundRect(x, y, w, h, r, stroke=1, fill=0)
    c.restoreState()


def triangle(c, x: float, y: float, w: float, h: float, color: str):
    """Right-pointing play triangle inside the bounding box (x, y, w, h)."""
    p = c.beginPath()
    p.moveTo(x, y)
    p.lineTo(x, y + h)
    p.lineTo(x + w, y + h / 2)
    p.close()
    c.setFillColor(HexColor(color))
    c.drawPath(p, stroke=0, fill=1)


def arrow(c, x: float, y: float, w: float, color: str, lw: float = 0.8):
    c.saveState()
    c.setStrokeColor(HexColor(color))
    c.setLineWidth(lw)
    c.line(x, y, x + w, y)
    c.line(x + w - 2.2, y + 2.2, x + w, y)
    c.line(x + w - 2.2, y - 2.2, x + w, y)
    c.restoreState()


def fmt_dur(minutes: int) -> str:
    h, m = divmod(int(minutes), 60)
    return f"{h}:{m:02d}:00" if h else f"{m}:00"


def extract_video_id(s: str) -> str:
    s = (s or "").strip()
    if re.fullmatch(r"[\w-]{11}", s):
        return s
    m = re.search(r"(?:youtu\.be/|[?&]v=|/embed/|/shorts/|/live/)([\w-]{11})", s)
    return m.group(1) if m else ""


def to_16x9(im: PILImage.Image) -> PILImage.Image:
    """hqdefault/sddefault are 4:3 with black bars: crop to real 16:9 frame."""
    w, h = im.size
    if abs(w / h - 4 / 3) < 0.05:
        nh = int(w * 9 / 16)
        top = (h - nh) // 2
        return im.crop((0, top, w, top + nh))
    return im


def make_background(t: dict, thumb: Optional[PILImage.Image]):
    """Gradient + blurred thumbnail tint + accent glow."""
    lw, lh = 140, 198
    bg1, bg2, acc = hex_rgb(t["bg1"]), hex_rgb(t["bg2"]), hex_rgb(t["accent"])
    ang = math.radians(160)
    dx, dy = math.sin(ang), -math.cos(ang)
    span = abs(lw * dx) + abs(lh * dy)
    img = PILImage.new("RGB", (lw, lh))
    px = img.load()
    for y in range(lh):
        for x in range(lw):
            p = ((x - lw / 2) * dx + (y - lh / 2) * dy) / span + 0.5
            k = min(1.0, max(0.0, p / 0.62))
            px[x, y] = tuple(int(bg2[i] * (1 - k) + bg1[i] * k) for i in range(3))
    if thumb is not None:
        tint = ImageOps.fit(thumb, (lw, lh)).filter(ImageFilter.GaussianBlur(6))
        tint = ImageEnhance.Color(tint).enhance(1.4)
        img = PILImage.blend(img, tint, 0.4)
        px = img.load()
    gx, gy = 0.72 * lw, 0.42 * lh
    for y in range(lh):
        a = 0.72 + 0.18 * min(1.0, y / (lh * 0.7))
        for x in range(lw):
            r, g, b = px[x, y]
            r, g, b = (r * (1 - a) + bg1[0] * a, g * (1 - a) + bg1[1] * a, b * (1 - a) + bg1[2] * a)
            d = math.hypot((x - gx) / (0.70 * lw), (y - gy) / (0.45 * lh))
            ga = 0.13 * max(0.0, 1 - d / 0.7)
            px[x, y] = (int(r * (1 - ga) + acc[0] * ga), int(g * (1 - ga) + acc[1] * ga), int(b * (1 - ga) + acc[2] * ga))
    img = img.resize((1240, 1754), PILImage.BICUBIC)
    buf = BytesIO()
    img.save(buf, "JPEG", quality=92)
    buf.seek(0)
    from reportlab.lib.utils import ImageReader
    return ImageReader(buf)


def prepare_thumb(thumb: PILImage.Image, w_pt: float, h_pt: float):
    """Cover-crop to bounding box, bake bottom gradient, return ImageReader at ~200 dpi."""
    W, H = int(w_pt / 72 * 200), int(h_pt / 72 * 200)
    im = ImageOps.fit(to_16x9(thumb), (W, H), PILImage.LANCZOS)
    ramp = PILImage.linear_gradient("L").resize((W, H)).point(lambda v: int(max(0.0, v / 255 - 0.55) / 0.45 * 0.55 * 255))
    im = PILImage.composite(PILImage.new("RGB", (W, H), (0, 0, 0)), im, ramp)
    buf = BytesIO()
    im.save(buf, "JPEG", quality=93)
    buf.seek(0)
    from reportlab.lib.utils import ImageReader
    return ImageReader(buf)


def lang_pill(native: str, font_path: Optional[str], fg: str, bg: str, size_pt: float = 9):
    """Indic text shaping via Pillow + Raqm if available."""
    if not (font_path and features.check("raqm")):
        return None
    try:
        s = 8
        font = ImageFont.truetype(font_path, int(size_pt * s), layout_engine=ImageFont.Layout.RAQM)
        l, t, r, b = font.getbbox(native)
        padx, pady = int(3 * MM * s), int(0.9 * MM * s)
        W, H = (r - l) + 2 * padx, (b - t) + 2 * pady
        im = PILImage.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        d.rounded_rectangle((0, 0, W - 1, H - 1), radius=H // 2, fill=bg)
        d.text((padx - l, pady - t), native, font=font, fill=fg)
        from reportlab.lib.utils import ImageReader
        return ImageReader(im), W / s, H / s
    except Exception:
        return None


def draw_seal(c, F: dict, t: dict, cx: float, cy: float, size: float, year: int):
    """Vector verified publication circular seal with perimeter text & checkmark."""
    k = size / 120.0
    acc, ink, txt = t["accent"], t["ink"], t["text"]
    c.saveState()
    c.setStrokeColor(HexColor(acc))
    c.setStrokeAlpha(0.55)
    c.setLineWidth(0.7)
    c.setDash(2 * k, 4 * k)
    c.circle(cx, cy, 56 * k, stroke=1, fill=0)
    c.restoreState()
    c.setFillColor(HexColor(acc))
    c.circle(cx, cy, 32 * k, stroke=0, fill=1)
    c.saveState()
    c.setStrokeColor(HexColor(ink))
    c.setLineWidth(6 * k)
    c.setLineCap(1)
    c.setLineJoin(1)
    p = c.beginPath()
    for i, (px, py) in enumerate([(46, 61), (56, 71), (75, 49)]):
        (p.moveTo if i == 0 else p.lineTo)(cx + (px - 60) * k, cy - (py - 60) * k)
    c.drawPath(p, stroke=1, fill=0)
    c.restoreState()
    label = f"VERIFIED VOLUME · {year} · OFFICIAL PUBLICATION ·"
    r = 44 * k
    fs, cs = 10.5 * k, 2.2 * k
    while text_w(label, F["disp_b"], fs, cs) + cs > 2 * math.pi * r * 0.985 and fs > 3:
        fs -= 0.1
        cs = fs * 0.21
    theta = math.pi
    for ch in label:
        w = pdfmetrics.stringWidth(ch, F["disp_b"], fs)
        mid = theta - (w / 2) / r
        c.saveState()
        c.translate(cx + r * math.cos(mid), cy + r * math.sin(mid))
        c.rotate(math.degrees(mid) - 90)
        draw_text(c, 0, 0, ch, F["disp_b"], fs, txt, align="center")
        c.restoreState()
        theta -= (w + cs) / r


def draw_hero(c, F: dict, t: dict, x: float, y: float, w: float, h: float, thumb: Optional[PILImage.Image], vid: str, minutes: Optional[int], chapters: int):
    """Terminal Player Window with Mac dots, thumbnail, play button, and scrubber waveform."""
    r = 4 * MM
    for i in range(8):
        fill_rr(c, x - i * 0.6 * MM, y - 3 * MM - i * 0.6 * MM, w + i * 1.2 * MM, h + i * 1.2 * MM, r + i * 0.6 * MM, "#000000", 0.05)
    fill_rr(c, x - 1.2 * MM, y - 1.2 * MM, w + 2.4 * MM, h + 2.4 * MM, r + 1.2 * MM, t["accent"], 0.07)
    fill_rr(c, x, y, w, h, r, t["ink"])

    bar_h, tl_h = 10 * MM, 18.5 * MM
    ty0, ty1 = y + tl_h, y + h - bar_h

    c.saveState()
    p = c.beginPath()
    p.roundRect(x, y, w, h, r)
    c.clipPath(p, stroke=0, fill=0)

    # Title bar
    cy = y + h - bar_h / 2
    cx = x + 4 * MM
    for col in (t["accent2"], t["accent"], "#4ADE80"):
        c.setFillColor(HexColor(col))
        c.circle(cx + 1.1 * MM, cy, 1.1 * MM, stroke=0, fill=1)
        cx += 4.2 * MM
    cx += 1 * MM
    cx += draw_text(c, cx, cy - 2.6, f"{vid or 'video'}.mp4", F["mono"], 7.5, t["muted"]) + 2.5 * MM
    arrow(c, cx, cy, 3.2 * MM, t["accent"])
    cx += 5.7 * MM
    draw_text(c, cx, cy - 2.6, "book.pdf", F["mono"], 7.5, t["text"])
    c.setStrokeColor(HexColor("#FFFFFF"))
    c.setStrokeAlpha(0.08)
    c.setLineWidth(0.6)
    c.line(x, ty1, x + w, ty1)
    c.setStrokeAlpha(1)

    # Thumbnail / video frame
    th = ty1 - ty0
    if thumb is not None:
        c.drawImage(prepare_thumb(thumb, w, th), x, ty0, w, th)
    else:
        c.saveState()
        pp = c.beginPath()
        pp.rect(x, ty0, w, th)
        c.clipPath(pp, stroke=0, fill=0)
        c.linearGradient(x, ty1, x + w, ty0, (HexColor(t["bg2"]), HexColor(t["bg1"])), extend=True)
        c.restoreState()

    if minutes:
        d = fmt_dur(minutes)
        bw = text_w(d, F["mono"], 8) + 4 * MM
        fill_rr(c, x + w - 3 * MM - bw, ty0 + 3 * MM, bw, 5 * MM, 1 * MM, "#000000", 0.8)
        draw_text(c, x + w - 3 * MM - bw + 2 * MM, ty0 + 3 * MM + 1.45 * MM, d, F["mono"], 8, "#FFFFFF")

    # Chapter timeline scrubber
    c.setStrokeColor(HexColor("#FFFFFF"))
    c.setStrokeAlpha(0.08)
    c.line(x, ty0, x + w, ty0)
    c.setStrokeAlpha(1)
    pad = 5 * MM
    ly = ty0 - 3 * MM - 6
    triangle(c, x + pad, ly, 4.5, 6, t["muted"])
    draw_text(c, x + pad + 8, ly, "0:00", F["mono"], 7, t["muted"])
    if chapters:
        draw_text(c, x + w / 2, ly, f"{chapters} chapters", F["mono"], 7, t["muted"], align="center")
    if minutes:
        draw_text(c, x + w - pad, ly, fmt_dur(minutes), F["mono"], 7, t["muted"], align="right")
    n = min(max(int(chapters or 0), 1), 40)
    bw, span = 0.7 * MM, w - 2 * pad
    for i in range(n):
        bh = (2.2 + ((i * 7) % 5) * 1.2) * MM
        bx = x + pad + (i * (span - bw) / (n - 1) if n > 1 else span / 2)
        active = i < n * 0.62
        c.setFillColor(HexColor(t["accent"] if active else "#FFFFFF"))
        c.setFillAlpha(1 if active else 0.19)
        c.roundRect(bx, y + 4 * MM, bw, bh, 0.4, stroke=0, fill=1)
        c.setFillAlpha(1)
    c.restoreState()
    stroke_rr(c, x, y, w, h, r, t["accent"], 0.33)


def wrap_words(words: list, font: str, size: float, cs: float, max_w: float) -> list:
    lines, cur = [[]], 0.0
    sp = text_w(" ", font, size, cs)
    for i, wd in enumerate(words):
        ww = text_w(wd, font, size, cs)
        if lines[-1] and cur + sp + ww > max_w:
            lines.append([])
            cur = 0.0
        cur += (sp if lines[-1] else 0) + ww
        lines[-1].append(i)
    return lines


def title_size(n: int) -> int:
    return 62 if n <= 20 else 48 if n <= 35 else 38 if n <= 55 else 30 if n <= 80 else 24


def load_cover_thumbnail(video: Video) -> Optional[PILImage.Image]:
    """Loads video thumbnail image from video.thumbnail_url or YouTube CDN, converts to RGB PIL Image."""
    urls = []
    if getattr(video, 'thumbnail_url', None):
        urls.append(video.thumbnail_url)
    vid = getattr(video, 'youtube_id', None) or extract_video_id(getattr(video, 'youtube_url', None))
    if vid:
        for name in ("maxresdefault", "sddefault", "hqdefault"):
            urls.append(f"https://i.ytimg.com/vi/{vid}/{name}.jpg")
    for u in urls:
        try:
            req = urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=5) as resp:
                data = resp.read()
            im = PILImage.open(BytesIO(data)).convert("RGB")
            if im.width > 120:
                return im
        except Exception:
            continue
    return None


# =============================================================================
# 100X PUBLICATION COVER ENGINE (STRICTLY ONE PAGE, ZERO HARDCODING)
# =============================================================================
def build_single_page_cover_bytes(video: Video, doc: Optional[Document], topics: List[Topic], theme: str = "gold") -> bytes:
    """Renders the publication book cover to an in-memory PDF buffer with zero hardcoding."""
    t = THEMES.get(theme, THEMES["gold"])
    F = register_cover_fonts()

    # Dynamic Data Extraction (Zero Hardcoding)
    vid = getattr(video, 'youtube_id', None) or extract_video_id(getattr(video, 'youtube_url', None)) or getattr(video, 'id', 'video')
    title = (video.title or "Technical Reference").strip()
    author = (video.channel_name or "Technical Author").strip()
    duration_min = round(video.duration_seconds / 60) if video.duration_seconds else None
    chapters = len(topics) if topics else 0
    models = 0
    if doc and doc.key_concepts_json and isinstance(doc.key_concepts_json, dict):
        models = len(doc.key_concepts_json.get("key_concepts", []))

    year = video.created_at.year if (hasattr(video, 'created_at') and video.created_at) else datetime.date.today().year
    thumb = load_cover_thumbnail(video)

    parts = [p.strip() for p in re.split(r"\s*[|｜]\s*", title) if p.strip()]
    main, tags = (parts[0] if parts else title), parts[1:4]
    if not tags and topics:
        tags = [t_item.title[:24] for t_item in topics[:3] if t_item.title]

    words = main.split() if main else ["GUIDE"]
    first_word = words[0] if words else "BOOK"
    caps = re.findall(r"[A-Z]", first_word)
    mark = ("".join(caps[:2]) or first_word[0]).upper()
    lang = next((k for k in LANGS if k in title.lower()), None)

    L, R = 25 * MM, PW - 14 * MM
    uw = R - L
    TOP = lambda mm: PH - mm * MM

    buf = BytesIO()
    cv = rl_canvas.Canvas(buf, pagesize=A4)
    cv.setTitle(title)
    cv.setAuthor(author or BRAND)
    cv.setSubject("Technical knowledge book cover")

    # 1. Background Layers
    cv.drawImage(make_background(t, thumb), 0, 0, PW, PH)
    cv.saveState()
    cv.setFillColor(HexColor(t["text"]))
    cv.setFillAlpha(0.12)
    for off in (0, 3.5):
        gx = off * MM
        while gx < PW:
            gy = off * MM
            while gy < PH:
                cv.circle(gx, gy, 0.55, stroke=0, fill=1)
                gy += 7 * MM
            gx += 7 * MM
    cv.restoreState()

    # Outlined Initials Watermark
    cv.saveState()
    wsz = 300
    ww = pdfmetrics.stringWidth(mark, F["disp_b"], wsz)
    wt = cv.beginText(PW + 14 * MM - ww, 26 * MM + 0.12 * wsz)
    wt.setFont(F["disp_b"], wsz)
    wt.setTextRenderMode(1)
    cv.setStrokeColor(HexColor(t["accent"]))
    cv.setStrokeAlpha(0.14)
    cv.setLineWidth(0.8)
    wt.textOut(mark)
    cv.drawText(wt)
    cv.restoreState()

    # 12mm Left Spine Binding
    sw = 12 * MM
    cv.saveState()
    sp = cv.beginPath()
    sp.rect(0, 0, sw, PH)
    cv.clipPath(sp, stroke=0, fill=0)
    cv.linearGradient(0, PH, 0, 0, (HexColor(t["accent"]), HexColor(t["accent2"])), extend=False)
    cv.restoreState()
    cv.saveState()
    spine_txt = f"{main.upper()[:44]} · {BRAND.upper()} · {year}"
    cs = 0.3 * 8
    while text_w(spine_txt, F["disp_b"], 8, cs) > 270 * MM and cs > 0:
        cs -= 0.1
    cv.translate(sw / 2 + 2.8, PH / 2)
    cv.rotate(90)
    draw_text(cv, 0, 0, spine_txt, F["disp_b"], 8, t["ink"], cs=cs, align="center")
    cv.restoreState()

    # 2. Header
    ly = TOP(12) - 10 * MM
    fill_rr(cv, L, ly, 10 * MM, 10 * MM, 2.5 * MM, t["accent"])
    triangle(cv, L + 3.4 * MM, ly + 2.5 * MM, 4.2 * MM, 5 * MM, t["ink"])
    bx = L + 13 * MM
    draw_text(cv, bx, ly + 5.6 * MM, BRAND.upper(), F["disp_b"], 11, t["text"], cs=0.12 * 11)
    draw_text(cv, bx, ly + 2.2 * MM, PRESS.upper(), F["disp"], 6.8, t["muted"], cs=0.14 * 6.8)
    draw_text(cv, R, ly + 5.6 * MM, "OFFICIAL PUBLICATION", F["disp"], 6.8, t["accent"], cs=0.16 * 6.8, align="right")
    draw_text(cv, R, ly + 2.2 * MM, f"VERIFIED VOLUME · {year}", F["disp"], 6.8, t["muted"], cs=0.16 * 6.8, align="right")

    # 3. Title Block
    y = TOP(12 + 10 + 12)
    kh = 5.5 * MM
    kx = L
    draw_text(cv, kx, y - kh + 1.6 * MM, "A VISUAL GUIDE", F["disp_b"], 7.5, t["accent"], cs=0.22 * 7.5)
    kx += text_w("A VISUAL GUIDE", F["disp_b"], 7.5, 0.22 * 7.5) + 2.5 * MM + 2.5 * MM
    cv.setStrokeColor(HexColor(t["accent"]))
    cv.setLineWidth(0.7)
    cv.line(kx - 2.5 * MM, y - kh / 2, kx + 7.5 * MM, y - kh / 2)
    kx += 10 * MM
    if lang:
        native, eng = LANGS[lang]
        pill = lang_pill(native, F.get("tamil_path"), "#FFFFFF", t["accent2"])
        if pill:
            img, pw_, ph_ = pill
            cv.drawImage(img, kx, y - kh / 2 - ph_ / 2, pw_, ph_, mask="auto")
        else:
            tw = text_w(eng, F["disp_b"], 8, 0.08 * 8) + 6 * MM
            fill_rr(cv, kx, y - kh / 2 - 2.8 * MM, tw, 5.6 * MM, 2.8 * MM, t["accent2"])
            draw_text(cv, kx + 3 * MM, y - kh / 2 - 1.0 * MM, eng, F["disp_b"], 8, "#FFFFFF", cs=0.08 * 8)
    y -= kh + 4 * MM

    size = title_size(len(main))
    max_title_h = 78 * MM
    while True:
        cs_t = -0.03 * size
        lines = wrap_words(words, F["disp_b"], size, cs_t, uw)
        widest = max(text_w(wd, F["disp_b"], size, cs_t) for wd in words)
        if (widest <= uw and len(lines) * size * 1.02 <= max_title_h) or size <= 16:
            break
        size -= 1
    lead = size * 1.02
    for line in lines:
        y -= lead
        x = L
        for i in line:
            col = t["accent"] if i == 0 else t["text"]
            x += draw_text(cv, x, y + lead * 0.2, words[i], F["disp_b"], size, col, cs=cs_t)
            x += text_w(" ", F["disp_b"], size, cs_t)
    y -= 0.2 * lead

    if tags:
        y -= 6 * MM
        x, row_h = L, 6.4 * MM
        y -= row_h
        for tg in tags:
            tw = text_w(tg, F["disp"], 8.5, 0.04 * 8.5) + 8 * MM
            if x + tw > R:
                x = L
                y -= row_h + 2 * MM
            stroke_rr(cv, x, y, tw, row_h, row_h / 2, t["accent"], 0.53, 0.7)
            draw_text(cv, x + 4 * MM, y + row_h / 2 - 2.9, tg, F["disp"], 8.5, t["text"], cs=0.04 * 8.5)
            x += tw + 2.5 * MM

    # 4. Bottom Blocks (Pinned to Page Bottom)
    foot_line = 11 * MM + 27 * MM + 5 * MM
    stats_top = foot_line + 7 * MM + 15 * MM
    hero_bottom = stats_top + 8 * MM
    hero_top = y - 9 * MM
    hero_h = hero_top - hero_bottom
    if hero_h < 60 * MM:
        hero_h = max(hero_h, 40 * MM)
    draw_hero(cv, F, t, L, hero_bottom, uw, hero_h, thumb, vid, duration_min, chapters)

    # Specs Grid 1.5 : 1 : 1 : 1
    gap = 4 * MM
    weights = [1.5, 1, 1, 1]
    cw = [(uw - 3 * gap) * wgt / sum(weights) for wgt in weights]
    dash = "—"
    cells = [("INSTRUCTOR / AUTHOR", author or dash, None),
             ("LECTURE DURATION", str(duration_min) if duration_min else dash, "min"),
             ("CURRICULUM", str(chapters) if chapters else dash, "chapters"),
             ("VERIFIED MODELS", str(models) if models else dash, "architectures")]
    x = L
    for (label, val, unit), wcol in zip(cells, cw):
        cv.setStrokeColor(HexColor(t["accent"]))
        cv.setLineWidth(2)
        cv.line(x, stats_top, x + wcol, stats_top)
        lab_y = stats_top - 2.5 * MM - 5.2
        draw_text(cv, x, lab_y, label, F["disp"], 6.5, t["muted"], cs=0.16 * 6.5)
        vy = lab_y - 1.5 * MM - 19
        if unit is None:
            fs = 15
            while text_w(val, F["serif_i"], fs) > wcol - 2 * MM and fs > 8:
                fs -= 0.5
            draw_text(cv, x, vy, val, F["serif_i"], fs, t["text"])
        else:
            vw = draw_text(cv, x, vy, val, F["disp_b"], 26, t["accent"])
            draw_text(cv, x + vw + 1.5 * MM, vy, unit, F["disp"], 8, t["muted"])
        x += wcol + gap

    # Footer Editorial Box & Circular Seal
    cv.setStrokeColor(HexColor("#FFFFFF"))
    cv.setStrokeAlpha(0.12)
    cv.setLineWidth(0.7)
    cv.line(L, foot_line, R, foot_line)
    cv.setStrokeAlpha(1)
    seal = 27 * MM
    draw_seal(cv, F, t, R - seal / 2, 11 * MM + seal / 2, seal, year)
    style = ParagraphStyle("ed", fontName=F["disp"], fontSize=7.6, leading=7.6 * 1.6, textColor=HexColor(t["muted"]))
    ed = Paragraph(
        f'<font name="{F["disp_b"]}" color="{t["text"]}">EDITORIAL SYNTHESIS · {BRAND.upper()} AI.</font> '
        "Autonomously synthesized from a long-form technical video. Transforms video transcript audio, code "
        "demonstrations and architectural patterns into an authoritative, publication-grade reference manual "
        "with timestamped video citations.", style)
    pw_ = uw - seal - 7 * MM
    _, ph_ = ed.wrap(pw_, 60 * MM)
    ed.drawOn(cv, L, 11 * MM + seal / 2 - ph_ / 2)

    cv.showPage()
    cv.save()
    buf.seek(0)
    return buf.getvalue()


# =============================================================================
# RUNNING HEADERS & FOOTERS (INTERIOR PAGES)
# =============================================================================
def add_header_footer(canvas, doc):
    """Draws running publication canvas headers and footers with dynamic page numbers on interior pages."""
    canvas.saveState()
    page_w, page_h = doc.pagesize

    # Running Header
    canvas.setFont("Helvetica-Bold", 8)
    canvas.setFillColor(colors.HexColor('#4F46E5'))
    canvas.drawString(INTERIOR_L_MARGIN, page_h - 32, "YOUTUBETOLEARN • TECHNICAL KNOWLEDGE BOOK")

    canvas.setFont("Helvetica", 8)
    canvas.setFillColor(colors.HexColor('#94A3B8'))
    canvas.drawRightString(page_w - INTERIOR_R_MARGIN, page_h - 32, "PUBLICATION EDITION")

    canvas.setStrokeColor(colors.HexColor('#E2E8F0'))
    canvas.setLineWidth(0.75)
    canvas.line(INTERIOR_L_MARGIN, page_h - 38, page_w - INTERIOR_R_MARGIN, page_h - 38)
    canvas.line(INTERIOR_L_MARGIN, 38, page_w - INTERIOR_R_MARGIN, 38)

    # Running Footer (Starts at Page 2 because Cover is Page 1)
    canvas.setFont("Helvetica", 8)
    canvas.drawString(INTERIOR_L_MARGIN, 24, "Generated by Youtubetolearn Engine")
    page_num = canvas.getPageNumber() + 1
    canvas.drawRightString(page_w - INTERIOR_R_MARGIN, 24, f"Page {page_num}")
    canvas.restoreState()


# Legacy helper functions preserved for backwards compatibility
def create_ytl_logo_drawing(width=48, height=36):
    d = Drawing(width, height)
    return d


def draw_cover_canvas(canvas, doc):
    pass


def fetch_thumbnail_flowable(url: str, target_width: float = 500):
    if not url:
        return None, 0
    try:
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req, timeout=4.5) as resp:
            raw_data = resp.read()
        pil_img = PILImage.open(BytesIO(raw_data)).convert('RGB')
        orig_w, orig_h = pil_img.size
        if abs(orig_w / orig_h - 4/3) < 0.05:
            target_h_crop = int(orig_w * 9 / 16)
            top = (orig_h - target_h_crop) // 2
            bottom = top + target_h_crop
            pil_img = pil_img.crop((0, top, orig_w, bottom))
        out_buf = BytesIO()
        pil_img.save(out_buf, format='JPEG', quality=95)
        out_buf.seek(0)
        target_height = target_width * (9.0 / 16.0)
        rl_img = RLImage(out_buf, width=target_width, height=target_height)
        rl_img.hAlign = 'CENTER'
        return rl_img, target_height
    except Exception as e:
        logger.warning(f"Could not fetch thumbnail for PDF: {e}")
        return None, 0


# =============================================================================
# TEXT NORMALIZATION & MARKDOWN ENGINES
# =============================================================================
def normalize_text_for_pdf(text: str) -> str:
    """Normalizes Unicode typographic characters, non-breaking hyphens, smart quotes, and symbols into ASCII equivalents."""
    if not text:
        return ""
    replacements = {
        '\u2011': '-', '\u2010': '-', '\u2012': '-', '\u2013': '-', '\u2014': '--', '\u2015': '--',
        '\u2018': "'", '\u2019': "'", '\u201a': "'", '\u201b': "'", '\u201c': '"', '\u201d': '"',
        '\u201e': '"', '\u201f': '"', '\u00a0': ' ', '\u202f': ' ', '\u200b': '', '\u200c': '',
        '\u200d': '', '\u2002': ' ', '\u2003': ' ', '\u2192': '->', '\u2190': '<-', '\u2194': '<->',
        '\u2713': '[v]', '\u2714': '[v]', '\u2705': '[v]', '\u274c': '[x]', '\u2716': 'x',
        '\u2265': '>=', '\u2264': '<=', '\u2260': '!=', '\u00f7': '/', '\u00b1': '+/-', '\u2026': '...',
        '\U0001f5fa': '[Map]', '\U0001f4bb': '[Code]', '\U0001f4cb': '[Summary]', '\U0001f3af': '[Target]',
        '\U0001f4d6': '[Notes]', '\U0001f4a1': '[Idea]', '\U0001f4da': '[Book]', '\U0001f680': '[Launch]',
    }
    for uni_char, ascii_char in replacements.items():
        text = text.replace(uni_char, ascii_char)
    return text


def parse_markdown_to_reportlab_html(text: str) -> str:
    """Safely converts inline markdown tags into valid ReportLab XML without tag collisions or double escaping."""
    if not text:
        return ""
    text = normalize_text_for_pdf(text)

    # 1. Normalize common HTML tag aliases
    text = re.sub(r'<strong\b[^>]*>', '<b>', text, flags=re.IGNORECASE)
    text = re.sub(r'</strong>', '</b>', text, flags=re.IGNORECASE)
    text = re.sub(r'<em\b[^>]*>', '<i>', text, flags=re.IGNORECASE)
    text = re.sub(r'</em>', '</i>', text, flags=re.IGNORECASE)
    text = re.sub(r'<br\s*/?>', '<br/>', text, flags=re.IGNORECASE)

    # 2. Tokenize allowed safe tags (<b>, </b>, <i>, </i>, <br/>) so html.escape() does NOT turn them into literal visible text!
    tag_tokens = {}

    def preserve_tag(m):
        tok = f"XRLTAGPH{len(tag_tokens)}X"
        tag_tokens[tok] = m.group(0)
        return tok

    text = re.sub(r'</?(?:b|i|br)(?:\s*/?)>', preserve_tag, text, flags=re.IGNORECASE)

    # 3. Escape remaining raw angle brackets and special XML characters
    escaped = html.escape(text)

    # 4. Handle inline code blocks `code`
    code_placeholders = {}

    def replace_code(match):
        code_str = match.group(1)
        token = f"XRLCODEPH{len(code_placeholders)}X"
        code_placeholders[token] = f'<font name="Courier" color="#4F46E5"><b>{code_str}</b></font>'
        return token

    escaped = re.sub(r'`([^`]+)`', replace_code, escaped)

    # 5. Handle Markdown bold & italic
    escaped = re.sub(r'\*\*([^*]+)\*\*', r'<b>\1</b>', escaped)
    escaped = re.sub(r'__([^_]+)__', r'<b>\1</b>', escaped)
    escaped = re.sub(r'\*([^*]+)\*', r'<i>\1</i>', escaped)
    escaped = re.sub(r'_([^_]+)_', r'<i>\1</i>', escaped)

    # 6. Restore preserved tags
    for tok, original_tag in tag_tokens.items():
        escaped = escaped.replace(tok, original_tag)

    # 7. Restore code placeholders
    for tok, code_markup in code_placeholders.items():
        escaped = escaped.replace(tok, code_markup)

    return escaped


def safe_create_paragraph(raw_text: str, style: ParagraphStyle, prefix: str = ""):
    """Creates a ReportLab Paragraph with formatted XML, with safe fallback to plain escaped text on parse errors."""
    if not raw_text or raw_text.strip() in ["Text content", "---", ""]:
        return None
    raw_text = normalize_text_for_pdf(raw_text)
    formatted_html = f"{prefix}{parse_markdown_to_reportlab_html(raw_text)}"
    try:
        return Paragraph(formatted_html, style)
    except Exception:
        plain_html = f"{prefix}{html.escape(raw_text)}"
        try:
            return Paragraph(plain_html, style)
        except Exception:
            return Paragraph(html.escape(raw_text), style)


def create_code_block_box(code_raw: str, code_style: ParagraphStyle) -> Paragraph:
    """Formats preformatted code into an elegant, syntax-highlighted block with exact indentation, proper margins, and native page-splitting."""
    clean_code = html.unescape(code_raw)
    clean_code = normalize_text_for_pdf(clean_code)
    lines = clean_code.split('\n')

    formatted_lines = []
    max_line_len = 86

    for line in lines:
        leading_spaces = len(line) - len(line.lstrip(' '))
        content = line.lstrip(' ')
        esc_content = html.escape(content)

        # Token-wrap very long code lines to prevent overflow beyond right margin
        if len(line) > max_line_len:
            indent_prefix = '&nbsp;' * leading_spaces
            sub_lines = []
            curr = []
            curr_len = leading_spaces
            for token in re.split(r'(\s+|[;{},()\[\]])', esc_content):
                if not token:
                    continue
                t_clean = token.replace('&nbsp;', ' ')
                t_len = len(html.unescape(t_clean))
                if curr_len + t_len > max_line_len and curr:
                    sub_lines.append(''.join(curr))
                    curr = ['&nbsp;&nbsp;&nbsp;&nbsp;', token]
                    curr_len = leading_spaces + 4 + t_len
                else:
                    curr.append(token)
                    curr_len += t_len
            if curr:
                sub_lines.append(''.join(curr))

            wrapped_block = f"<br/>{indent_prefix}&nbsp;&nbsp;&nbsp;&nbsp;".join([
                (indent_prefix + sub_lines[0]) if sub_lines else ""
            ] + sub_lines[1:])
            formatted_lines.append(wrapped_block)
        else:
            indent_prefix = '&nbsp;' * leading_spaces
            formatted_lines.append(f"{indent_prefix}{esc_content}")

    html_code = "<br/>".join(formatted_lines)
    return Paragraph(f"<font face='Courier' color='#F8FAFC'>{html_code}</font>", code_style)


# =============================================================================
# PDF GENERATION ORCHESTRATOR
# =============================================================================
def generate_pdf_bytes(video: Video, doc: Document, topics: list) -> bytes:
    """Generates publication-grade, styled binary PDF document: Page 1 cover + Interior pages merged seamlessly."""
    # 1. Build Strictly 1-Page Cover (Page 1)
    cover_bytes = build_single_page_cover_bytes(video, doc, topics, theme="gold")

    # 2. Build Interior Document (Pages 2+)
    interior_buffer = BytesIO()
    doc_template = SimpleDocTemplate(
        interior_buffer,
        pagesize=A4,
        rightMargin=INTERIOR_R_MARGIN,
        leftMargin=INTERIOR_L_MARGIN,
        topMargin=INTERIOR_TOP_MARGIN,
        bottomMargin=INTERIOR_BOT_MARGIN
    )

    styles = getSampleStyleSheet()

    section_heading_style = ParagraphStyle(
        'SectionH2',
        parent=styles['Heading2'],
        fontSize=13,
        leading=17,
        textColor=colors.HexColor('#0F172A'),
        spaceBefore=16,
        spaceAfter=8,
        fontName='Helvetica-Bold',
        keepWithNext=True
    )

    subsection_heading_style = ParagraphStyle(
        'SubSectionH3',
        parent=styles['Heading3'],
        fontSize=11,
        leading=15,
        textColor=colors.HexColor('#1E293B'),
        spaceBefore=13,
        spaceAfter=6,
        fontName='Helvetica-Bold',
        keepWithNext=True
    )

    subsubsection_heading_style = ParagraphStyle(
        'SubSubSectionH4',
        parent=styles['Heading4'],
        fontSize=9.5,
        leading=13.5,
        textColor=colors.HexColor('#475569'),
        spaceBefore=10,
        spaceAfter=4,
        fontName='Helvetica-Bold',
        keepWithNext=True
    )

    body_style = ParagraphStyle(
        'DocBody',
        parent=styles['BodyText'],
        fontSize=9.5,
        leading=14.5,
        textColor=colors.HexColor('#334155'),
        spaceAfter=8
    )

    takeaway_style = ParagraphStyle(
        'DocTakeaway',
        parent=styles['Normal'],
        fontSize=9.5,
        leading=14.5,
        textColor=colors.HexColor('#065F46'),
        backColor=colors.HexColor('#ECFDF5'),
        borderColor=colors.HexColor('#10B981'),
        borderWidth=1,
        borderPadding=10,
        spaceAfter=12
    )

    code_style = ParagraphStyle(
        'DocCode',
        parent=styles['Code'],
        fontSize=7.5,
        leading=10.5,
        textColor=colors.HexColor('#F8FAFC'),
        backColor=colors.HexColor('#0F172A'),
        borderColor=colors.HexColor('#334155'),
        borderWidth=1,
        borderPadding=10,
        borderRadius=4,
        spaceBefore=8,
        spaceAfter=12,
        fontName='Courier'
    )

    table_cell_style = ParagraphStyle(
        'TableCell',
        parent=styles['Normal'],
        fontSize=8.5,
        leading=12,
        textColor=colors.HexColor('#1E293B')
    )

    table_header_style = ParagraphStyle(
        'TableHeader',
        parent=styles['Normal'],
        fontSize=8.5,
        leading=12,
        textColor=colors.HexColor('#FFFFFF'),
        fontName='Helvetica-Bold'
    )

    story = []

    # =========================================================================
    # INTERIOR PAGE 1 (Overall Book Page 2): CONTENT ROADMAP & CHAPTER BREAKDOWN
    # =========================================================================
    if topics:
        story.append(Paragraph("<b>Content Roadmap & Chapter Breakdown</b>", section_heading_style))
        roadmap_data = [[
            Paragraph("<b>Chapter</b>", table_header_style),
            Paragraph("<b>Topic Title</b>", table_header_style),
            Paragraph("<b>Time Range & Summary</b>", table_header_style)
        ]]

        for t in topics:
            order_p = Paragraph(f"<b>Ch {t.topic_order}</b>", table_cell_style)
            title_p = Paragraph(f"<b>{parse_markdown_to_reportlab_html(t.title or '')}</b>", table_cell_style)

            s_mins = int((t.start_time or 0) // 60)
            s_secs = int((t.start_time or 0) % 60)
            e_mins = int((t.end_time or 0) // 60)
            e_secs = int((t.end_time or 0) % 60)
            time_str = f"{s_mins:02d}:{s_secs:02d} - {e_mins:02d}:{e_secs:02d}"

            summary_text = parse_markdown_to_reportlab_html(t.summary or '')
            time_p = Paragraph(f"<font color='#4F46E5'><b>[{time_str}]</b></font> {summary_text}", table_cell_style)
            roadmap_data.append([order_p, title_p, time_p])

        rm_table = Table(roadmap_data, colWidths=[48, 155, 296])
        rm_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#0F172A')),
            ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
            ('VALIGN', (0, 0), (-1, -1), 'TOP'),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#CBD5E1')),
            ('BOX', (0, 0), (-1, -1), 1, colors.HexColor('#6366F1')),
            ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#F8FAFC')]),
            ('TOPPADDING', (0, 0), (-1, -1), 6),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
        ]))
        story.append(rm_table)
        story.append(Spacer(1, 14))

    # Dynamic Video Technical Specifications Table (Zero Hardcoding)
    duration_mins = int((video.duration_seconds or 0) // 60)
    key_concepts = (doc.key_concepts_json.get('key_concepts', []) if doc and doc.key_concepts_json else [])
    channel = html.escape(video.channel_name or "N/A")

    story.append(Paragraph("<b>Key Technical Specifications & Profile</b>", section_heading_style))
    spec_data = [
        [Paragraph("<b>Item / Specification</b>", table_header_style), Paragraph("<b>Value / Details</b>", table_header_style)],
        [Paragraph("<b>Instructor / Author</b>", table_cell_style), Paragraph(channel, table_cell_style)],
        [Paragraph("<b>Total Lecture Duration</b>", table_cell_style), Paragraph(f"{duration_mins} Minutes ({video.duration_seconds or 0} seconds)", table_cell_style)],
        [Paragraph("<b>Curriculum Topics</b>", table_cell_style), Paragraph(f"{len(topics)} Chapters", table_cell_style)],
        [Paragraph("<b>Verified Concepts</b>", table_cell_style), Paragraph(f"{len(key_concepts)} Architectural Models", table_cell_style)],
        [Paragraph("<b>Content Classification</b>", table_cell_style), Paragraph(html.escape(video.content_type or 'Technical Tutorial'), table_cell_style)],
        [Paragraph("<b>Synthesis Engine</b>", table_cell_style), Paragraph("YouTubeToLearn AI Document Synthesis", table_cell_style)]
    ]
    spec_table = Table(spec_data, colWidths=[165, 334])
    spec_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#4F46E5')),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#CBD5E1')),
        ('BOX', (0, 0), (-1, -1), 1, colors.HexColor('#4F46E5')),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#F8FAFC')]),
        ('TOPPADDING', (0, 0), (-1, -1), 5),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
    ]))
    story.append(spec_table)
    story.append(PageBreak())

    # =========================================================================
    # INTERIOR PAGE 2: EXECUTIVE SUMMARY & CORE MISSION
    # =========================================================================
    if doc and doc.executive_summary:
        story.append(Paragraph("<b>Executive Summary</b>", section_heading_style))
        story.append(Paragraph(parse_markdown_to_reportlab_html(doc.executive_summary), body_style))
        story.append(Spacer(1, 14))

    # =========================================================================
    # MAIN TAKEAWAYS & KEY CONCEPTS GRID
    # =========================================================================
    if doc and doc.main_takeaway:
        story.append(Paragraph("<b>Main Architectural Takeaway</b>", section_heading_style))
        story.append(Paragraph(f"<b>Core Insight:</b> {parse_markdown_to_reportlab_html(doc.main_takeaway)}", takeaway_style))
        story.append(Spacer(1, 14))

    if key_concepts:
        story.append(Paragraph("<b>Key Concepts & Watch Timestamps</b>", section_heading_style))
        kc_data = [[
            Paragraph("<b>#</b>", table_header_style),
            Paragraph("<b>Concept & Description</b>", table_header_style),
            Paragraph("<b>Timestamp</b>", table_header_style)
        ]]

        for idx, kc in enumerate(key_concepts, 1):
            kc_title = parse_markdown_to_reportlab_html(str(kc.get('title', '')))
            kc_desc = parse_markdown_to_reportlab_html(str(kc.get('description', '')))
            timestamp = html.escape(str(kc.get('timestamp', 'N/A')))

            concept_p = Paragraph(f"<b>{kc_title}</b><br/><font color='#475569'>{kc_desc}</font>", table_cell_style)
            ts_p = Paragraph(f"<font color='#4F46E5'><b>{timestamp}</b></font>", table_cell_style)
            idx_p = Paragraph(f"<b>{idx:02d}</b>", table_cell_style)

            kc_data.append([idx_p, concept_p, ts_p])

        kc_table = Table(kc_data, colWidths=[26, 385, 88])
        kc_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#4F46E5')),
            ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
            ('VALIGN', (0, 0), (-1, -1), 'TOP'),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#CBD5E1')),
            ('BOX', (0, 0), (-1, -1), 1, colors.HexColor('#4F46E5')),
            ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#F8FAFC')]),
            ('TOPPADDING', (0, 0), (-1, -1), 6),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
        ]))
        story.append(kc_table)
    story.append(PageBreak())

    # =========================================================================
    # DETAILED TOPIC BREAKDOWN & BEAUTIFIED MARKDOWN NOTES
    # =========================================================================
    if doc and doc.markdown_content:
        story.append(Paragraph("<b>Detailed Topic Breakdown & Notes</b>", section_heading_style))
        story.append(HRFlowable(width="100%", thickness=1.5, color=colors.HexColor('#6366F1'), spaceAfter=12))

        md_lines = doc.markdown_content.split('\n')
        in_code_block = False
        code_buffer = []
        table_buffer = []

        def flush_table(tbl_lines):
            if not tbl_lines:
                return
            rows = []
            for line in tbl_lines:
                if '---' in line:
                    continue
                cells = [c.strip() for c in line.strip('|').split('|')]
                if any(cells):
                    rows.append(cells)
            if not rows:
                return

            num_cols = max(len(r) for r in rows)
            total_table_width = PRINTABLE_WIDTH

            # Dynamic Content-Weighted Column Width Allocation
            if num_cols == 1:
                col_widths = [total_table_width]
            elif num_cols == 2:
                col_widths = [150.0, 349.0]  # 30% / 70% for Key/Value
            elif num_cols == 3:
                col_widths = [90.0, 160.0, 249.0]  # 18% / 32% / 50%
            elif num_cols == 4:
                col_widths = [85.0, 120.0, 144.0, 150.0]  # 17% / 24% / 29% / 30% for Category/Method/Syntax/Description
            else:
                lengths = []
                for c_idx in range(num_cols):
                    col_char_len = max((len(r[c_idx]) for r in rows if c_idx < len(r)), default=10)
                    lengths.append(max(col_char_len, 8))
                total_chars = sum(lengths)
                col_widths = [max(45.0, total_table_width * (l / total_chars)) for l in lengths]
                scale = total_table_width / sum(col_widths)
                col_widths = [w * scale for w in col_widths]

            tbl_data = []
            for r_idx, row in enumerate(rows):
                row_cells = []
                for cell in row:
                    style = table_header_style if r_idx == 0 else table_cell_style
                    row_cells.append(safe_create_paragraph(cell, style))
                while len(row_cells) < num_cols:
                    row_cells.append(Paragraph("", table_cell_style))
                tbl_data.append(row_cells)

            pdf_tbl = Table(tbl_data, colWidths=col_widths, hAlign='LEFT')
            pdf_tbl.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#0F172A')),
                ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
                ('VALIGN', (0, 0), (-1, -1), 'TOP'),
                ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#CBD5E1')),
                ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#F8FAFC')]),
                ('TOPPADDING', (0, 0), (-1, -1), 6),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
                ('LEFTPADDING', (0, 0), (-1, -1), 8),
                ('RIGHTPADDING', (0, 0), (-1, -1), 8),
            ]))
            story.append(Spacer(1, 6))
            story.append(pdf_tbl)
            story.append(Spacer(1, 10))

        for line in md_lines:
            stripped = line.strip()

            # Handle fenced code blocks
            if stripped.startswith('```'):
                if in_code_block:
                    in_code_block = False
                    raw_code = '\n'.join(code_buffer)
                    code_box = create_code_block_box(raw_code, code_style)
                    story.append(Spacer(1, 4))
                    story.append(code_box)
                    story.append(Spacer(1, 8))
                    code_buffer = []
                else:
                    if table_buffer:
                        flush_table(table_buffer)
                        table_buffer = []
                    in_code_block = True
                    code_buffer = []
                continue

            if in_code_block:
                code_buffer.append(line)
                continue

            # Handle Markdown Tables
            if stripped.startswith('|') and stripped.endswith('|'):
                table_buffer.append(stripped)
                continue
            else:
                if table_buffer:
                    flush_table(table_buffer)
                    table_buffer = []

            # Handle Horizontal Rules (---, ***, ___)
            if stripped in ['---', '***', '___']:
                story.append(Spacer(1, 4))
                story.append(HRFlowable(width="100%", thickness=0.75, color=colors.HexColor('#E2E8F0'), spaceBefore=6, spaceAfter=8))
                continue

            # Handle Blockquotes (> text)
            if stripped.startswith('>'):
                quote_text = stripped.lstrip('>').strip()
                p = safe_create_paragraph(quote_text, body_style, prefix="<i>“ </i>")
                if p:
                    callout_tbl = Table([[p]], colWidths=[PRINTABLE_WIDTH], hAlign='LEFT')
                    callout_tbl.setStyle(TableStyle([
                        ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#F8FAFC')),
                        ('LINELEFT', (0, 0), (0, -1), 3, colors.HexColor('#6366F1')),
                        ('BOX', (0, 0), (-1, -1), 0.5, colors.HexColor('#E2E8F0')),
                        ('TOPPADDING', (0, 0), (-1, -1), 6),
                        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
                        ('LEFTPADDING', (0, 0), (-1, -1), 10),
                        ('RIGHTPADDING', (0, 0), (-1, -1), 10),
                    ]))
                    story.append(Spacer(1, 4))
                    story.append(callout_tbl)
                    story.append(Spacer(1, 6))
                continue

            # Handle Markdown Headers & Content (NO manual <b> wrapping to prevent double escaping!)
            if stripped:
                if stripped.startswith('# '):
                    h_text = stripped[2:].strip()
                    p = safe_create_paragraph(h_text, section_heading_style)
                    if p:
                        story.append(p)
                elif stripped.startswith('## '):
                    h_text = stripped[3:].strip()
                    p = safe_create_paragraph(h_text, section_heading_style)
                    if p:
                        story.append(p)
                elif stripped.startswith('### '):
                    h_text = stripped[4:].strip()
                    p = safe_create_paragraph(h_text, subsection_heading_style)
                    if p:
                        story.append(p)
                elif stripped.startswith('#### '):
                    h_text = stripped[5:].strip()
                    p = safe_create_paragraph(h_text, subsubsection_heading_style)
                    if p:
                        story.append(p)
                elif stripped.startswith('- ') or stripped.startswith('* '):
                    b_text = stripped[2:].strip()
                    p = safe_create_paragraph(b_text, body_style, prefix="<font color='#4F46E5'>•</font> ")
                    if p:
                        story.append(p)
                elif re.match(r'^\d+\.\s', stripped):
                    match = re.match(r'^(\d+)\.\s+(.*)', stripped)
                    if match:
                        num, num_text = match.group(1), match.group(2)
                        p = safe_create_paragraph(num_text, body_style, prefix=f"<b>{num}.</b> ")
                        if p:
                            story.append(p)
                    else:
                        p = safe_create_paragraph(stripped, body_style)
                        if p:
                            story.append(p)
                else:
                    p = safe_create_paragraph(stripped, body_style)
                    if p:
                        story.append(p)

        if table_buffer:
            flush_table(table_buffer)

    doc_template.build(story, onFirstPage=add_header_footer, onLaterPages=add_header_footer)
    interior_buffer.seek(0)
    interior_bytes = interior_buffer.getvalue()

    # 3. Seamlessly Merge Cover + Interior with PyMuPDF
    merged_doc = pymupdf.open("pdf", cover_bytes)
    interior_doc = pymupdf.open("pdf", interior_bytes)
    merged_doc.insert_pdf(interior_doc)
    return merged_doc.tobytes()


# =============================================================================
# EXPORT PAYLOAD API ROUTER ENDPOINT
# =============================================================================
async def generate_export_payload(db: AsyncSession, video_id: str, format_type: str):
    """Generates formatted document export in Markdown, PDF, HTML, or JSON."""
    format_type = (format_type or "markdown").lower().strip()
    result = await db.execute(select(Video).where(Video.id == video_id))
    video = result.scalars().first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found.")

    topics_res = await db.execute(select(Topic).where(Topic.video_id == video_id).order_by(Topic.topic_order))
    topics = topics_res.scalars().all()

    doc_res = await db.execute(select(Document).where(Document.video_id == video_id))
    doc = doc_res.scalars().first()

    clean_title = (video.title or "Video_Documentation").replace(" ", "_").replace("/", "_").replace("\\", "_")

    if format_type == "json":
        json_data = {
            "brand": "YouTubeToLearn",
            "video": {
                "id": video.id,
                "title": video.title,
                "channel": video.channel_name,
                "duration_seconds": video.duration_seconds,
                "youtube_url": video.youtube_url
            },
            "executive_summary": doc.executive_summary if doc else "",
            "main_takeaway": doc.main_takeaway if doc else "",
            "key_concepts": doc.key_concepts_json.get("key_concepts", []) if doc and doc.key_concepts_json else [],
            "topics": [
                {
                    "order": t.topic_order,
                    "title": t.title,
                    "summary": t.summary,
                    "start_time": t.start_time,
                    "end_time": t.end_time,
                    "source_type": t.source_type
                } for t in topics
            ],
            "markdown_content": doc.markdown_content if doc else ""
        }
        return Response(
            content=json.dumps(json_data, indent=2),
            media_type="application/json",
            headers={"Content-Disposition": f'attachment; filename="{clean_title}.json"'}
        )

    elif format_type == "pdf":
        pdf_bytes = generate_pdf_bytes(video, doc, topics)
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={"Content-Disposition": f'attachment; filename="{clean_title}.pdf"'}
        )

    elif format_type == "html":
        # Formatted HTML document stream
        html_content = f"""<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>{html.escape(video.title)} — YouTubeToLearn Book Documentation</title>
    <style>
        body {{ font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 40px; color: #1e293b; line-height: 1.6; background: #f8fafc; }}
        .container {{ max-width: 900px; margin: 0 auto; background: #ffffff; padding: 40px; border-radius: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.05); }}
        .brand {{ color: #4f46e5; font-size: 1.4rem; font-weight: 800; letter-spacing: 0.05em; margin-bottom: 4px; }}
        .tagline {{ color: #6366f1; font-size: 0.85rem; font-weight: 600; text-transform: uppercase; margin-bottom: 15px; }}
        .brand-box {{ background: #f1f5f9; border: 1px solid #cbd5e1; padding: 12px 16px; border-radius: 8px; font-size: 0.9rem; color: #475569; margin-bottom: 25px; }}
        h1 {{ color: #0f172a; border-bottom: 2px solid #e2e8f0; padding-bottom: 12px; margin-top: 10px; }}
        h2 {{ color: #1e1b4b; margin-top: 30px; border-bottom: 1px solid #f1f5f9; padding-bottom: 6px; }}
        .badge {{ background: #e0e7ff; color: #4338ca; padding: 4px 8px; border-radius: 4px; font-weight: 600; font-size: 0.85em; }}
        .card {{ background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; margin-bottom: 20px; }}
        .takeaway {{ background: #ecfdf5; border-left: 4px solid #10b981; padding: 15px; margin-bottom: 20px; border-radius: 0 8px 8px 0; }}
        pre {{ background: #0f172a; color: #f8fafc; padding: 16px; border-radius: 8px; overflow-x: auto; font-family: monospace; font-size: 0.9em; }}
    </style>
</head>
<body>
    <div class="container">
        <div class="brand">YOUTUBETOLEARN</div>
        <div class="tagline">Technical Knowledge Book & Export Engine</div>
        <div class="brand-box">
            <strong>Platform Detail:</strong> This technical book was automatically generated by <strong>YouTubeToLearn</strong>. YouTubeToLearn transforms video lectures, technical tutorials, and talks into structured, publication-grade digital books, complete with executive summaries, topic roadmaps, timestamped concepts, and code notes.
        </div>

        <h1>{html.escape(video.title)}</h1>
        <p><strong>Channel:</strong> {html.escape(video.channel_name or 'N/A')} | <strong>Duration:</strong> {int((video.duration_seconds or 0)//60)} mins | <strong>Chapters:</strong> {len(topics)}</p>

        <div class="card">
            <h3>📋 Executive Summary</h3>
            <p>{html.escape(doc.executive_summary if doc else '')}</p>
        </div>

        <div class="takeaway">
            <strong>🎯 Main Takeaway:</strong> {html.escape(doc.main_takeaway if doc else '')}
        </div>

        <h2>💡 Key Concepts & Timestamps</h2>
        <ul>
            {"".join([f"<li><strong>{html.escape(kc.get('title',''))}</strong> — {html.escape(kc.get('description',''))} <span class='badge'>{html.escape(kc.get('timestamp',''))}</span></li>" for kc in (doc.key_concepts_json.get('key_concepts', []) if doc and doc.key_concepts_json else [])])}
        </ul>

        <h2>📝 Detailed Topic Breakdown & Notes</h2>
        {"".join([f"<div class='card'><h4>{t.topic_order}. {html.escape(t.title or '')} <span class='badge'>{html.escape(t.source_type or '')}</span></h4><p>{html.escape(t.summary or '')}</p></div>" for t in topics])}
    </div>
</body>
</html>"""
        return Response(
            content=html_content,
            media_type="text/html",
            headers={"Content-Disposition": f'attachment; filename="{clean_title}.html"'}
        )

    else: # Default Markdown
        md_text = f"# YOUTUBETOLEARN — Technical Knowledge Book\n\n> Generated by YouTubeToLearn Engine\n\n" + (doc.markdown_content if doc else f"# {video.title}\n\nNo documentation available.")
        return Response(
            content=md_text,
            media_type="text/markdown",
            headers={"Content-Disposition": f'attachment; filename="{clean_title}.md"'}
        )
