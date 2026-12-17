"""Builds the site's binary assets into docs/: subset web fonts and app screenshots.
Icons, the wordmark and the social preview images come from src/brand.mjs (the app's brand sources, D-083).

Run with a Python that has fonttools, brotli and pillow:  python src/make_assets.py
Sources: the app repo (../dailybible) for fonts and screenshots.
"""
from pathlib import Path

from fontTools import subset
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT.parent / "dailybible"
OUT = ROOT / "docs"
FONTS = APP / "node_modules/@expo-google-fonts"
SCREENS = APP / "build-output/screens/owner-2026-11-05-vc15"

# Latin, Latin-1, Latin Extended-A (pl, ro), general punctuation, euro sign.
UNICODES = "U+0000-00FF,U+0100-017F,U+0218-021B,U+2000-206F,U+20AC,U+2122,U+2190-2193"


def fonts():
    (OUT / "fonts").mkdir(parents=True, exist_ok=True)
    for family, weight in [("literata", "400Regular"), ("literata", "600SemiBold"),
                           ("literata", "400Regular_Italic"), ("inter", "400Regular"),
                           ("inter", "500Medium"), ("inter", "600SemiBold")]:
        name = f"{family.capitalize()}_{weight}"
        src = FONTS / family / weight / f"{name}.ttf"
        dst = OUT / "fonts" / f"{family}-{weight.lower().replace('_', '-')}.woff2"
        subset.main([str(src), f"--unicodes={UNICODES}", "--flavor=woff2", "--layout-features=*",
                     f"--output-file={dst}"])


def screens():
    (OUT / "img").mkdir(parents=True, exist_ok=True)
    for src, name in [("owner-bible-03-home.png", "app-hoy"), ("owner-bible-02-audio.png", "app-escuchar")]:
        im = Image.open(SCREENS / src).convert("RGB")
        im = im.crop((0, 150, 1080, 2330))  # drop the status bar and the gesture bar
        for wd in (360, 720):
            im.resize((wd, round(im.height * wd / im.width)), Image.LANCZOS).save(
                OUT / "img" / f"{name}-{wd}.webp", quality=82, method=6)
    # The film still on the home card, for the "Ver" feature.
    still = Image.open(SCREENS / "owner-bible-03-home.png").convert("RGB").crop((56, 366, 1026, 912))
    for wd in (480, 960):
        still.resize((wd, round(still.height * wd / still.width)), Image.LANCZOS).save(
            OUT / "img" / f"pasaje-{wd}.webp", quality=80, method=6)


if __name__ == "__main__":
    fonts()
    (OUT / "img").mkdir(parents=True, exist_ok=True)
    screens()
    print("assets ok")
