import json
import sys
from pathlib import Path

import cv2
import numpy as np

JOBS = [
    ("kapija", "stones-kapija.json"),
    ("rostilj", "stones-rostilj.json"),
    ("stepenice", "stones-stepenice.json"),
]


def piece_mask(pieces, width, height):
    mask = np.zeros((height, width), np.uint8)
    for piece in pieces:
        points = np.array([[x * width, y * height] for x, y in piece["p"]], np.int32)
        cv2.fillPoly(mask, [points], 255)
    return mask


def empty_background(image, pieces):
    height, width = image.shape[:2]
    kernel = max(3, int(round(width / 120)))
    mask = cv2.dilate(piece_mask(pieces, width, height), np.ones((kernel, kernel), np.uint8), iterations=3)
    scale = min(1.0, 320 / width)
    small = cv2.resize(image, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
    small_mask = cv2.resize(mask, (small.shape[1], small.shape[0]), interpolation=cv2.INTER_NEAREST)
    filled = cv2.inpaint(small, small_mask, 20, cv2.INPAINT_TELEA)
    filled = cv2.GaussianBlur(filled, (0, 0), 6)
    filled = cv2.resize(filled, (width, height), interpolation=cv2.INTER_CUBIC).astype(np.float32) * 0.85
    soft = cv2.GaussianBlur(mask, (0, 0), kernel * 2).astype(np.float32)[..., None] / 255
    return (image * (1 - soft) + filled * soft).astype(np.uint8)


def main():
    args = [arg for arg in sys.argv[1:] if arg != "--force"]
    force = "--force" in sys.argv[1:]
    root = Path(args[0] if args else ".")
    for name, data in JOBS:
        image = cv2.imread(str(root / "public" / "images" / f"{name}.jpg"))
        pieces = json.loads((root / "public" / "data" / data).read_text())["pieces"]
        target = root / "public" / "images" / f"{name}-empty.jpg"
        if target.exists() and not force:
            print(f"skip {target} (exists, use --force to overwrite)")
            continue
        cv2.imwrite(str(target), empty_background(image, pieces), [cv2.IMWRITE_JPEG_QUALITY, 84])
        print(target)


if __name__ == "__main__":
    main()
