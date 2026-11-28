"""Prepare a receipt photo before it goes to the AI.

Phone photos are 3-12 MB. A receipt is readable at 2000 px on the long side,
and a smaller image is faster and uses less of the free AI quota. Decoding
with Pillow also proves the upload really is an image.
"""

import io

from PIL import Image, ImageOps, UnidentifiedImageError

MAX_SIDE_PX = 2000
JPEG_QUALITY = 85
# Refuse decompression bombs (a tiny file that expands to a huge image).
Image.MAX_IMAGE_PIXELS = 60_000_000


class NotAnImage(Exception):
    pass


def prepare_image(data: bytes) -> tuple[bytes, str]:
    """Return (image bytes, mime) ready for the AI: upright, at most MAX_SIDE_PX, JPEG."""
    try:
        with Image.open(io.BytesIO(data)) as img:
            img.load()
            img = ImageOps.exif_transpose(img)  # phones store rotation in EXIF
            if img.mode not in ("RGB", "L"):
                img = img.convert("RGB")
            if max(img.size) > MAX_SIDE_PX:
                img.thumbnail((MAX_SIDE_PX, MAX_SIDE_PX), Image.Resampling.LANCZOS)
            out = io.BytesIO()
            # Re-encoding also drops EXIF metadata such as GPS location.
            img.save(out, format="JPEG", quality=JPEG_QUALITY, optimize=True)
            return out.getvalue(), "image/jpeg"
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError, ValueError) as exc:
        raise NotAnImage(str(exc)) from exc
