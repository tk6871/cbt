# 반응형 이미지를 정해진 형식으로 생성한다.

"""Build optional display derivatives; source files are never modified.

Theme derivatives only. Question/explanation resizing is intentionally disabled.
"""

import hashlib
import json
import shutil
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets/responsive"
OUT.mkdir(exist_ok=True)
STAGING = ROOT / "work/responsive-images-unused"
STAGING.mkdir(parents=True, exist_ok=True)
paths = {
    str(p.relative_to(ROOT))
    for p in (ROOT / "assets/theme").rglob("*")
    if p.suffix.lower() in {".jpg", ".jpeg", ".png", ".webp"} and not p.stem.endswith("-small")
}
manifest = {}
original_bytes = variant_bytes = 0
for asset in sorted(paths):
    source = ROOT / asset
    digest = hashlib.sha256(b"responsive-v2" + source.read_bytes()).hexdigest()[:16]
    with Image.open(source) as raw:
        if getattr(raw, "is_animated", False):
            continue
        oriented = ImageOps.exif_transpose(raw)
        image = oriented.convert(
            "RGBA" if "A" in oriented.getbands() or "transparency" in oriented.info else "RGB"
        )
        width, height = image.size
        # Preserve the art-directed mobile companion already used by the round cards.
        companion = source.with_name(source.stem + "-small.webp")
        if source.suffix == ".webp" and companion.is_file():
            with Image.open(companion) as small:
                variants = [{"src": str(companion.relative_to(ROOT)), "width": small.width}]
            manifest[asset] = {"width": width, "height": height, "variants": variants}
            original_bytes += source.stat().st_size
            variant_bytes += companion.stat().st_size
            continue
        candidates = []
        for size in [192, 640]:
            if size >= width:
                continue
            target = OUT / f"{digest}-{size}.webp"
            if not target.exists():
                image.resize((size, round(height * size / width)), Image.Resampling.LANCZOS).save(
                    target, format="WEBP", lossless=True, method=4
                )
            if target.stat().st_size >= source.stat().st_size * 0.7:
                continue
            candidates.append({"src": str(target.relative_to(ROOT)), "width": size})
            variant_bytes += target.stat().st_size
        if candidates:
            manifest[asset] = {"width": width, "height": height, "variants": candidates}
            original_bytes += source.stat().st_size
(ROOT / "data/responsive-images.json").write_text(
    json.dumps(manifest, ensure_ascii=False, separators=(",", ":")) + "\n"
)
used = {v["src"] for entry in manifest.values() for v in entry["variants"]}
# Keep rejected derivatives out of the deployment, in ignored work/ for review.
for file in OUT.glob("*.webp"):
    if str(file.relative_to(ROOT)) not in used:
        shutil.move(str(file), str(STAGING / file.name))
print(
    json.dumps(
        {
            "sources": len(manifest),
            "originalBytes": original_bytes,
            "derivativeBytes": variant_bytes,
        }
    )
)
