from pathlib import Path
from PIL import Image, ImageOps, ImageChops

BASE_DIR = Path(__file__).resolve().parent
IMAGE_DIR = BASE_DIR / "images" / "products"
BACKUP_DIR = BASE_DIR / "images_backup"
OUTPUT_DIR = BASE_DIR / "images_preview"

SIZE = 800
PADDING = 35

FORMATS = {".png", ".jpg", ".jpeg", ".webp"}

EXCLUDED_IMAGES = {
    "Persian Ruins Wedding at Sunset.png"
}

OUTPUT_DIR.mkdir(exist_ok=True)

for file in IMAGE_DIR.iterdir():

    if not file.is_file():
        continue

    if file.suffix.lower() not in FORMATS:
        continue

    if file.name in EXCLUDED_IMAGES:
        print(f"SKIPPED: {file.name}")
        continue

    try:
        # Use the original backup if available
        original = BACKUP_DIR / file.name

        if not original.exists():
            original = file

        with Image.open(original) as img:
            img = ImageOps.exif_transpose(img)
            img = img.convert("RGBA")

            # Replace transparency with white
            white = Image.new("RGBA", img.size, "white")
            white.alpha_composite(img)
            img = white.convert("RGB")

            # Detect non-white areas
            background = Image.new("RGB", img.size, "white")
            diff = ImageChops.difference(img, background)
            diff = diff.convert("L")
            mask = diff.point(lambda p: 255 if p > 25 else 0)

            # Remove extra white margins
            bbox = mask.getbbox()

            if bbox:
                img = img.crop(bbox)

            # Resize while preserving aspect ratio
            max_size = SIZE - 2 * PADDING

            scale = min(
                max_size / img.width,
                max_size / img.height
            )

            new_width = max(1, round(img.width * scale))
            new_height = max(1, round(img.height * scale))

            img = img.resize(
                (new_width, new_height),
                Image.Resampling.LANCZOS
            )

            # Create standard canvas
            canvas = Image.new("RGB", (SIZE, SIZE), "white")

            x = (SIZE - img.width) // 2
            y = (SIZE - img.height) // 2

            canvas.paste(img, (x, y))

            output = OUTPUT_DIR / file.name

            if file.suffix.lower() in {".jpg", ".jpeg", ".webp"}:
                canvas.save(output, quality=95)
            else:
                canvas.save(output)

        print(f"OK: {file.name}")

    except Exception as e:
        print(f"ERROR: {file.name} - {e}")

print("\nFinished!")
print(f"Preview folder: {OUTPUT_DIR}")