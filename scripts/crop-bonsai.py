from pathlib import Path
from PIL import Image, ImageSequence

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "output"


def crop_animated_gif(src: Path, dst: Path, pad: int = 18) -> None:
    if not src.exists():
        print(f"skip missing: {src}")
        return

    with Image.open(src) as im:
        base_size = im.size
        frames_rgba = []
        durations = []

        canvas = Image.new("RGBA", base_size, (0, 0, 0, 0))
        for frame in ImageSequence.Iterator(im):
            durations.append(int(frame.info.get("duration", 100)))
            disposal = frame.info.get("disposal_method", 2)
            rgba = frame.convert("RGBA")
            if disposal == 2:
                comp = Image.new("RGBA", base_size, (0, 0, 0, 0))
                comp.paste(rgba, (0, 0), rgba)
                frames_rgba.append(comp)
                canvas = Image.new("RGBA", base_size, (0, 0, 0, 0))
            else:
                canvas.paste(rgba, (0, 0), rgba)
                frames_rgba.append(canvas.copy())

    union_bbox = None
    for fr in frames_rgba:
        bbox = fr.getbbox()
        if not bbox:
            continue
        if union_bbox is None:
            union_bbox = list(bbox)
        else:
            union_bbox[0] = min(union_bbox[0], bbox[0])
            union_bbox[1] = min(union_bbox[1], bbox[1])
            union_bbox[2] = max(union_bbox[2], bbox[2])
            union_bbox[3] = max(union_bbox[3], bbox[3])

    if union_bbox is None:
        print(f"skip empty: {src}")
        return

    x0 = max(0, union_bbox[0] - pad)
    y0 = max(0, union_bbox[1] - pad)
    x1 = min(base_size[0], union_bbox[2] + pad)
    y1 = min(base_size[1], union_bbox[3] + pad)

    cropped_p = []
    for fr in frames_rgba:
        crop = fr.crop((x0, y0, x1, y1))
        alpha = crop.getchannel("A")
        # Quantize RGB to 255 colors reserving index 255 strictly for transparency.
        rgb = crop.convert("RGB")
        pal = rgb.quantize(colors=255, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
        mask = alpha.point(lambda a: 255 if a < 128 else 0)
        pal.paste(255, mask=mask)
        pal.info["transparency"] = 255
        cropped_p.append(pal)

    cropped_p[0].save(
        dst,
        save_all=True,
        append_images=cropped_p[1:],
        duration=durations,
        loop=0,
        disposal=2,
        transparency=255,
        optimize=False,
    )
    print(f"wrote {dst.name}: {base_size} -> ({x1 - x0}, {y1 - y0}), frames={len(cropped_p)}, bytes={dst.stat().st_size}")


if __name__ == "__main__":
    crop_animated_gif(OUT / "bonsai-growth.gif", OUT / "bonsai-display.gif", pad=16)
    crop_animated_gif(OUT / "bonsai.gif", OUT / "bonsai-sway-display.gif", pad=16)
