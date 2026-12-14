from pathlib import Path

import cv2
import numpy as np
import resvg_py


class IconManager:
  ICON_SIZE = 22
  ICONS_DIR = (Path(__file__).resolve().parents[3] / "assets" / "icons")

  def __init__(self):
    self.icons = self._load_icons()

  def _load_icons(self):
    icons = {}

    for name in ("blur", "plant", "lighting"):
        path = self.ICONS_DIR / f"{name}.svg"

        if not path.exists():
          raise FileNotFoundError(path)

        svg = path.read_text(encoding="utf-8")
        png = resvg_py.svg_to_bytes(svg, width=self.ICON_SIZE, height=self.ICON_SIZE)
        image = cv2.imdecode(np.frombuffer(png, dtype=np.uint8), cv2.IMREAD_UNCHANGED)

        if image is None or image.ndim != 3 or image.shape[2] != 4:
          raise RuntimeError(f"Invalid SVG icon: {name}")

        icons[name] = image

        print(f"[UI] Loaded icon: {name}")

    return icons

  def draw(self, canvas, name, x, y):
    """Рисует SVG с альфа-композитингом. x/y — левый верхний угол."""

    icon = self.icons[name]

    height, width = icon.shape[:2]
    canvas_height, canvas_width = canvas.shape[:2]

    x2 = min(x + width, canvas_width)
    y2 = min(y + height, canvas_height)

    if x < 0 or y < 0 or x >= canvas_width or y >= canvas_height:
      return

    visible_width = x2 - x
    visible_height = y2 - y

    icon = icon[:visible_height, :visible_width]

    roi = canvas[y:y2, x:x2]

    alpha = icon[:, :, 3:4].astype(np.float32) / 255.0

    foreground = icon[:, :, :3].astype(np.float32)
    background = roi.astype(np.float32)

    roi[:] = (foreground * alpha + background * (1.0 - alpha)).astype(np.uint8)
