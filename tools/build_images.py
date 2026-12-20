"""Makes the download page's tab icons and its link-preview picture (the card WhatsApp shows
when the link is shared) from the RichBake Go brand files.

Run from anywhere:  python download-page/tools/build_images.py   (needs Pillow)

Inputs come from the admin website's brand folder, which brand-assets/build_brand_assets.py
makes. Re-run this after the designer's files change and that script has been run.
"""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = Path(__file__).resolve().parent
PAGE = HERE.parent
ROOT = PAGE.parent
BRAND_IN = ROOT / "Website" / "frontend-admin" / "public" / "brand"
OUT = PAGE / "assets" / "brand"

RICH_BROWN = (74, 17, 0)  # #4A1100
ROASTED_BROWN = (139, 46, 0)  # #8B2E00
RICH_ORANGE = (255, 106, 0)  # #FF6A00
AMBER = (255, 164, 0)  # #FFA400
CREAM = (255, 242, 217)  # #FFF2D9

FONT_DIR = Path("C:/Windows/Fonts")


def font(name: str, size: int) -> ImageFont.FreeTypeFont:
    for candidate in (FONT_DIR / name, Path("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf")):
        if candidate.exists():
            return ImageFont.truetype(str(candidate), size)
    return ImageFont.load_default(size)


def save(img: Image.Image, name: str) -> None:
    path = OUT / name
    img.save(path, optimize=True)
    print(f"  {path.relative_to(ROOT)}  {img.width}x{img.height}")


def glow(size: tuple[int, int], centre: tuple[int, int], radius: int, colour: tuple[int, int, int], alpha: int) -> Image.Image:
    layer = Image.new("RGBA", size, (0, 0, 0, 0))
    x, y = centre
    ImageDraw.Draw(layer).ellipse((x - radius, y - radius, x + radius, y + radius), fill=(*colour, alpha))
    return layer.filter(ImageFilter.GaussianBlur(radius / 2))


def main() -> None:
    icon = Image.open(BRAND_IN / "app-icon.png").convert("RGBA")
    word_light = Image.open(BRAND_IN / "wordmark-light.png").convert("RGBA")

    print("Download page")
    save(icon.resize((32, 32), Image.Resampling.LANCZOS), "favicon-32.png")
    save(icon.resize((192, 192), Image.Resampling.LANCZOS), "icon-192.png")

    # Apple touch icon must be opaque.
    touch = Image.new("RGBA", (180, 180), (*RICH_BROWN, 255))
    touch.alpha_composite(icon.resize((180, 180), Image.Resampling.LANCZOS))
    save(touch.convert("RGB"), "apple-touch-icon.png")

    # Link preview: 1200 x 630.
    w, h = 1200, 630
    card = Image.new("RGBA", (w, h), (*RICH_BROWN, 255))
    card.alpha_composite(glow((w, h), (1020, 120), 360, RICH_ORANGE, 150))
    card.alpha_composite(glow((w, h), (120, 640), 300, ROASTED_BROWN, 255))

    big_icon = icon.resize((300, 300), Image.Resampling.LANCZOS)
    card.alpha_composite(big_icon, (800, 165))

    word_w = 600
    word = word_light.resize((word_w, round(word_light.height * word_w / word_light.width)), Image.Resampling.LANCZOS)
    card.alpha_composite(word, (70, 120))

    draw = ImageDraw.Draw(card)
    draw.text((84, 345), "Download the app for sales reps", font=font("segoeuib.ttf", 44), fill=CREAM)
    draw.text((84, 410), "Install on your Android phone in a few taps.", font=font("segoeui.ttf", 30), fill=CREAM)

    pill_font = font("segoeuib.ttf", 28)
    label = "Download for Android"
    tw = draw.textlength(label, font=pill_font)
    draw.rounded_rectangle((84, 485, 84 + tw + 64, 545), radius=30, fill=AMBER)
    draw.text((84 + 32, 498), label, font=pill_font, fill=RICH_BROWN)

    save(card.convert("RGB"), "og-image.png")


if __name__ == "__main__":
    main()
