"""Slice AI-generated sprite sheets (art/sheets/*.png) into transparent WebP pictures.

Usage: python art/slice.py
Each sheet is a grid; items are listed row by row in SHEETS. Background (near-white / light grey) touching the
cell edges is made transparent, then the item is trimmed and scaled to fit SIZE x SIZE.
"""
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent
OUT = ROOT.parent / "public" / "img"
SIZE = 256

SHEETS = {
    "pairs1.png": ("pics", 4, 3, ["regen", "paraplu", "koe", "melk", "kip", "ei", "hond", "bot", "bij", "zonnebloem", "sleutel", "slot"]),
    "pairs2.png": ("pics", 4, 3, ["voet", "sok", "muis", "kaas", "brandweerman", "vuur", "dokter", "pleister", "pinguin", "vis", "vogel", "vogelhuisje"]),
    "pairs3.png": ("pics", 4, 3, ["kok", "pan", "politieagent", "politieauto", "boer", "trekker", "kapper", "schaar", "eekhoorn", "eikel", "spin", "spinnenweb"]),
    "pairs4.png": ("pics", 4, 3, ["wind", "vlieger", "uil", "maan", "egel", "blaadjes", "kabouter", "paddenstoel", "piet", "schoorsteen", "chocoladeletter", "schoen"]),
    "pairs5.png": ("pics", 4, 3, ["stoomboot", "zee", "sinterklaas", "paard", "zak", "cadeau", "sneeuwpop-neus", "wortel", "schaatsen", "ijs", "slee", "sneeuwheuvel"]),
    "seq1.png": ("seq", 3, 4, ["kip-1", "kip-2", "kip-3", "bloem-1", "bloem-2", "bloem-3", "vlinder-1", "vlinder-2", "vlinder-3", "kikker-1", "kikker-2", "kikker-3"]),
    "seq2.png": ("seq", 3, 4, ["dag-1", "dag-2", "dag-3", "school-1", "school-2", "school-3", "aankleden-1", "aankleden-2", "aankleden-3", "slapen-1", "slapen-2", "slapen-3"]),
    "seq3.png": ("seq", 3, 4, ["sneeuwpop-1", "sneeuwpop-2", "sneeuwpop-3", "taart-1", "taart-2", "taart-3", "appel-1", "appel-2", "appel-3", "ballon-1", "ballon-2", "ballon-3"]),
    "stickers1.png": ("stickers", 4, 4, [f"s{i:02d}" for i in range(1, 17)]),
    "stickers2.png": ("stickers", 4, 4, [f"s{i:02d}" for i in range(17, 33)]),
}


def transparent(cell: Image.Image) -> Image.Image:
    # Sheets usually come with a transparent background already; keep it.
    if cell.mode == "RGBA" and (np.asarray(cell)[..., 3] < 20).mean() > 0.05:
        return cell
    rgb = np.asarray(cell.convert("RGB")).astype(int)
    h, w, _ = rgb.shape
    # Background = bright, unsaturated pixels connected to the border.
    bright = rgb.min(axis=2) > 225
    flat = (rgb.max(axis=2) - rgb.min(axis=2)) < 18
    bg_like = bright & flat
    bg = np.zeros((h, w), bool)
    q = deque([(y, x) for x in range(w) for y in (0, h - 1)] + [(y, x) for y in range(h) for x in (0, w - 1)])
    while q:
        y, x = q.popleft()
        if bg[y, x] or not bg_like[y, x]:
            continue
        bg[y, x] = True
        for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
            if 0 <= ny < h and 0 <= nx < w and not bg[ny, nx]:
                q.append((ny, nx))
    alpha = Image.fromarray(np.where(bg, 0, 255).astype("uint8")).filter(ImageFilter.GaussianBlur(0.8))
    out = cell.convert("RGBA")
    out.putalpha(alpha)
    return out


def main_piece(item: Image.Image) -> Image.Image:
    """Drop small fragments of neighbouring sprites: keep only components touching the biggest blob's area."""
    a = np.asarray(item.getchannel("A")) > 40
    h, w = a.shape
    k = 4  # work on a downscaled grid for speed
    small = a[: h - h % k, : w - w % k].reshape(h // k, k, w // k, k).any(axis=(1, 3))
    sh, sw = small.shape
    label = np.zeros(small.shape, int)
    sizes = [0]
    for y in range(sh):
        for x in range(sw):
            if small[y, x] and not label[y, x]:
                n = len(sizes)
                sizes.append(0)
                q = deque([(y, x)])
                label[y, x] = n
                while q:
                    cy, cx = q.popleft()
                    sizes[n] += 1
                    for ny in range(cy - 1, cy + 2):
                        for nx in range(cx - 1, cx + 2):
                            if 0 <= ny < sh and 0 <= nx < sw and small[ny, nx] and not label[ny, nx]:
                                label[ny, nx] = n
                                q.append((ny, nx))
    if len(sizes) <= 2:
        return item
    big = max(sizes)
    border = set(label[0, :]) | set(label[-1, :]) | set(label[:, 0]) | set(label[:, -1])
    # Fragments touching the cell edge are pieces of the neighbouring sprite unless they're large.
    keep = np.isin(label, [i for i, s in enumerate(sizes) if i and (s >= big * 0.4 or (i not in border and s >= big * 0.08))])
    mask = np.zeros((h, w), bool)
    mask[: sh * k, : sw * k] = np.repeat(np.repeat(keep, k, 0), k, 1)
    arr = np.asarray(item).copy()
    arr[..., 3] = np.where(mask, arr[..., 3], 0)
    return Image.fromarray(arr)


def main() -> None:
    for sheet, (folder, cols, rows, names) in SHEETS.items():
        src = ROOT / "sheets" / sheet
        if not src.exists():
            print("missing", src)
            continue
        im = Image.open(src).convert("RGBA")
        W, H = im.size
        (OUT / folder).mkdir(parents=True, exist_ok=True)
        for i, name in enumerate(names):
            c, r = i % cols, i // cols
            cell = im.crop((c * W // cols, r * H // rows, (c + 1) * W // cols, (r + 1) * H // rows))
            item = main_piece(transparent(cell))
            bbox = item.getchannel("A").point(lambda a: 255 if a > 40 else 0).getbbox()
            if bbox:
                pad = 6
                item = item.crop((max(0, bbox[0] - pad), max(0, bbox[1] - pad), min(item.width, bbox[2] + pad), min(item.height, bbox[3] + pad)))
            item.thumbnail((SIZE, SIZE), Image.LANCZOS)
            canvas = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
            canvas.paste(item, ((SIZE - item.width) // 2, (SIZE - item.height) // 2))
            canvas.save(OUT / folder / f"{name}.webp", "WEBP", quality=82, method=6)
        print(f"{sheet}: {len(names)} -> img/{folder}/")


if __name__ == "__main__":
    main()
