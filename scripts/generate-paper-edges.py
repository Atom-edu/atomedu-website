"""Build texture-matched paper sheets and transparent torn edges.

Run from the repository root with: python3 scripts/generate-paper-edges.py
"""

from pathlib import Path
from random import Random

from PIL import Image, ImageEnhance


ROOT = Path(__file__).resolve().parents[1]
IMAGES = ROOT / "images"
WIDTH, HEIGHT = 2400, 112


def cover(source: Image.Image, width: int, height: int) -> Image.Image:
    scale = max(width / source.width, height / source.height)
    resized = source.resize((round(source.width * scale), round(source.height * scale)), Image.Resampling.LANCZOS)
    left = (resized.width - width) // 2
    top = (resized.height - height) // 2
    return resized.crop((left, top, left + width, top + height)).convert("RGB")


def tint(source: Image.Image, color: tuple[int, int, int], strength: float) -> Image.Image:
    grayscale = ImageEnhance.Contrast(source.convert("L")).enhance(1.2)
    neutral = Image.merge("RGB", (grayscale, grayscale, grayscale))
    return Image.blend(neutral, Image.new("RGB", source.size, color), strength)


def tear_alpha(seed: int, base: int = 72) -> Image.Image:
    rng = Random(seed)
    anchors = [base + rng.uniform(-10, 10) for _ in range(WIDTH // 18 + 2)]
    low = [rng.uniform(-1.8, 1.8) for _ in range(WIDTH)]
    alpha = Image.new("L", (WIDTH, HEIGHT), 0)
    pixels = alpha.load()
    for x in range(WIDTH):
        index, fraction = divmod(x, 18)
        line = anchors[index] * (1 - fraction / 18) + anchors[index + 1] * fraction / 18 + low[x]
        for y in range(max(0, int(line) - 6), min(HEIGHT, int(line) + 8)):
            pixels[x, y] = max(0, min(255, round((line + 3.5 - y) * 36)))
        for y in range(max(0, int(line) - 6)):
            pixels[x, y] = 255
    return alpha


def save_edge(name: str, source: Image.Image, seed: int) -> None:
    image = cover(source, WIDTH, HEIGHT).convert("RGBA")
    image.putalpha(tear_alpha(seed))
    image.save(IMAGES / f"edge-{name}.png", optimize=True)


cotton = Image.open(IMAGES / "paper-cotton.jpg").convert("RGB")
crumpled = Image.open(IMAGES / "paper-crumpled.jpg").convert("RGB")
for name, source, seed in [
    ("cotton-a", cotton, 19),
    ("cotton-b", cotton, 47),
    ("crumpled-a", crumpled, 71),
    ("crumpled-b", crumpled, 91),
]:
    save_edge(name, source, seed)

for name, color, seed in [
    ("blue", (36, 117, 157), 107),
    ("red", (168, 55, 66), 131),
    ("gold", (194, 125, 31), 163),
]:
    sheet = tint(crumpled, color, 0.82)
    sheet.save(IMAGES / f"paper-{name}.jpg", quality=90, optimize=True)
    save_edge(name, sheet, seed)

mask = Image.new("RGBA", (WIDTH, HEIGHT), (255, 255, 255, 0))
mask.putalpha(tear_alpha(19))
mask.save(IMAGES / "edge-mask-bottom.png", optimize=True)
