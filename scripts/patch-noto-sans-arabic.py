"""Patch Noto Sans Arabic TTF weights for clean Quranic/Arabic harakat rendering.

Fixes two OpenType issues in Noto Sans Arabic:
1. Removes GSUB ligature substitutions for Shaddah + Kasra (uni06510650) and
   Shaddah + Kasratan (uni0651064D) so Kasra/Kasratan remain positioned below
   the base letter while Shaddah stays above.
2. Raises Shaddah (uni0651) Mark2 Y-anchor in GPOS MarkToMark (mkmk) lookups so
   Zabar (Fatha) and Damma sit cleanly above Shaddah without touching or overlapping.
3. Ensures usWinAscent accommodates stacked marks on tall ascenders without clipping,
   and renames the family to 'Noto Sans Arabic Noor' per SIL OFL 1.1.
"""

from __future__ import annotations

import os
import tempfile
import urllib.request
from pathlib import Path
from fontTools.ttLib import TTFont

WEIGHTS = ("Regular", "SemiBold", "Bold")
BASE_URL = "https://github.com/notofonts/notofonts.github.io/raw/main/fonts/NotoSansArabic/full/ttf"
TARGET_SHADDAH_MARK2_Y = 720
MIN_WIN_ASCENT = 1550
SHADDAH_KASRA_LIGS = {"uni06510650", "uni0651064D"}

ROOT_DIR = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT_DIR / "src" / "fonts" / "noto-sans-arabic-noor"


def ensure_source_font(cache_dir: Path, weight: str) -> Path:
    """Return a cached upstream NotoSansArabic TTF path, downloading if needed."""
    src_path = cache_dir / f"NotoSansArabic-{weight}.ttf"
    if not src_path.exists():
        url = f"{BASE_URL}/NotoSansArabic-{weight}.ttf"
        print(f"Downloading {url}...")
        urllib.request.urlretrieve(url, src_path)
    return src_path


def remove_shaddah_kasra_ligatures(font: TTFont) -> int:
    """Remove GSUB ligatures that force Kasra/Kasratan above the base letter."""
    removed = 0
    gsub = font["GSUB"].table
    for lookup in gsub.LookupList.Lookup:
        for subtable in lookup.SubTable:
            st = getattr(subtable, "ExtSubTable", subtable)
            if not hasattr(st, "ligatures"):
                continue
            ligs_for_shaddah = st.ligatures.get("uni0651")
            if not ligs_for_shaddah:
                continue
            kept = [lig for lig in ligs_for_shaddah if lig.LigGlyph not in SHADDAH_KASRA_LIGS]
            removed += len(ligs_for_shaddah) - len(kept)
            if kept:
                st.ligatures["uni0651"] = kept
            else:
                del st.ligatures["uni0651"]
    return removed


def raise_shaddah_mark2_anchor(font: TTFont, target_y: int) -> int:
    """Raise uni0651 Mark2 Y-coordinate in GPOS MarkToMark lookups."""
    updated = 0
    gpos = font["GPOS"].table
    for lookup in gpos.LookupList.Lookup:
        if lookup.LookupType != 6:
            continue
        for subtable in lookup.SubTable:
            st = getattr(subtable, "ExtSubTable", subtable)
            if "uni0651" not in st.Mark2Coverage.glyphs:
                continue
            idx = st.Mark2Coverage.glyphs.index("uni0651")
            for anchor in st.Mark2Array.Mark2Record[idx].Mark2Anchor:
                if anchor is not None and anchor.YCoordinate < target_y:
                    anchor.YCoordinate = target_y
                    updated += 1
    return updated


def rename_font_family(font: TTFont) -> None:
    """Rename font family strings to Noto Sans Arabic Noor (SIL OFL 1.1 compliance)."""
    for record in font["name"].names:
        if record.nameID not in (1, 3, 4, 6, 16):
            continue
        try:
            text = record.toUnicode()
        except Exception:
            continue
        new_text = (
            text.replace("Noto Sans Arabic", "Noto Sans Arabic Noor")
            .replace("NotoSansArabic", "NotoSansArabicNoor")
        )
        if new_text != text:
            record.string = new_text


def patch_weight(cache_dir: Path, weight: str) -> Path:
    """Patch one font weight and write it to src/fonts/noto-sans-arabic-noor/."""
    src_path = ensure_source_font(cache_dir, weight)
    font = TTFont(src_path)

    removed_ligs = remove_shaddah_kasra_ligatures(font)
    updated_anchors = raise_shaddah_mark2_anchor(font, TARGET_SHADDAH_MARK2_Y)

    if font["OS/2"].usWinAscent < MIN_WIN_ASCENT:
        font["OS/2"].usWinAscent = MIN_WIN_ASCENT

    rename_font_family(font)

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    out_path = OUT_DIR / f"NotoSansArabicNoor-{weight}.ttf"
    font.save(out_path)

    print(
        f"[{weight}] removed_ligs={removed_ligs}, "
        f"updated_mark2_anchors={updated_anchors}, saved={out_path.relative_to(ROOT_DIR)}"
    )
    return out_path


def main() -> None:
    default_cache = Path(os.environ.get("NOTO_SOURCE_DIR", tempfile.gettempdir()))
    cache_dir = default_cache if (default_cache / "NotoSansArabic-Regular.ttf").exists() else Path(tempfile.gettempdir())
    for weight in WEIGHTS:
        patch_weight(cache_dir, weight)


if __name__ == "__main__":
    main()
