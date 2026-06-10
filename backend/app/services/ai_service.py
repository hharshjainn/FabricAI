"""
AI Service — Virtual Try-On

MVP: Placeholder implementation using PIL compositing.
     Produces a watermarked overlay to simulate the workflow without a GPU.

Production upgrade path:
  1. Install CatVTON or IDM-VTON weights.
  2. Replace _run_model() with the actual inference call.
  3. The rest of the pipeline (validation, storage, status updates) stays the same.

CatVTON reference: https://github.com/zhengchong-liu/CatVTON
IDM-VTON reference: https://github.com/yisol/IDM-VTON
"""
import uuid
import logging
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter

from app.core.config import settings

logger = logging.getLogger(__name__)

GARMENT_COLORS = {
    "shirt": (70, 130, 180),    # steel blue tint
    "suit":  (50, 50, 80),      # dark navy tint
    "kurta": (139, 90, 43),     # warm earth tint
}


def _placeholder_generate(
    customer_image_path: Path,
    fabric_image_path: Path,
    garment_type: str,
) -> Path:
    """
    Placeholder visualization using PIL.

    Creates a composite that:
    - Keeps the customer image as base
    - Overlays a fabric-textured panel on the torso region
    - Adds a watermark noting this is an MVP placeholder

    Replace this function body with real model inference for production.
    """
    customer_img = Image.open(customer_image_path).convert("RGBA")
    fabric_img = Image.open(fabric_image_path).convert("RGBA")

    w, h = customer_img.size

    # Scale fabric to fill the torso region (roughly middle third of image)
    torso_top = int(h * 0.22)
    torso_bottom = int(h * 0.65)
    torso_h = torso_bottom - torso_top
    torso_w = int(w * 0.55)
    torso_x = int(w * 0.225)

    fabric_resized = fabric_img.resize((torso_w, torso_h), Image.LANCZOS)

    # Add tint based on garment type to distinguish outputs
    tint_color = GARMENT_COLORS.get(garment_type, (100, 100, 100))
    tint = Image.new("RGBA", fabric_resized.size, tint_color + (60,))
    fabric_tinted = Image.alpha_composite(fabric_resized, tint)

    # Soft-edge blend onto customer image
    mask = Image.new("L", fabric_resized.size, 0)
    draw_mask = ImageDraw.Draw(mask)
    draw_mask.rounded_rectangle([10, 10, torso_w - 10, torso_h - 10], radius=20, fill=180)
    mask = mask.filter(ImageFilter.GaussianBlur(radius=8))

    result = customer_img.copy()
    result.paste(fabric_tinted, (torso_x, torso_top), mask)

    # Watermark
    result_rgb = result.convert("RGB")
    draw = ImageDraw.Draw(result_rgb)
    watermark = f"[MVP PLACEHOLDER — {garment_type.upper()}]"
    draw.text((10, h - 30), watermark, fill=(255, 255, 255))
    draw.text((10, h - 50), "Replace with CatVTON/IDM-VTON for production", fill=(220, 220, 220))

    return result_rgb


def generate_tryon(
    customer_image_relative: str,
    fabric_image_relative: str,
    garment_type: str,
) -> str:
    """
    Main entry point called by Celery worker.

    Args:
        customer_image_relative: path relative to UPLOAD_DIR
        fabric_image_relative:   path relative to UPLOAD_DIR
        garment_type:            shirt | suit | kurta

    Returns:
        Relative path of the generated output image.

    To integrate CatVTON:
        from catvton import CatVTON
        model = CatVTON(...)
        output = model.infer(customer_img, fabric_img, garment_type)
        # save output and return relative path
    """
    upload_root = Path(settings.UPLOAD_DIR)
    customer_path = upload_root / customer_image_relative
    fabric_path = upload_root / fabric_image_relative

    if not customer_path.exists():
        raise FileNotFoundError(f"Customer image not found: {customer_path}")
    if not fabric_path.exists():
        raise FileNotFoundError(f"Fabric image not found: {fabric_path}")

    output_img = _placeholder_generate(customer_path, fabric_path, garment_type)

    # Save output
    output_dir = upload_root / "generated"
    output_dir.mkdir(parents=True, exist_ok=True)
    output_filename = f"{uuid.uuid4().hex}.jpg"
    output_path = output_dir / output_filename
    output_img.save(output_path, "JPEG", quality=92)

    logger.info(f"Generated try-on saved: {output_path}")
    return f"generated/{output_filename}"
