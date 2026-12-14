from pathlib import Path
import io
import cv2
import numpy as np

from .icons import IconManager

class ControlPanel:
  WIDTH = 300
  ICON_SIZE = 22
  BASE_DIR = Path(__file__).resolve().parents[2]
  ICONS_DIR = BASE_DIR / "assets" / "icons"
  BG_COLOR = (30, 34, 42)
  SECTION_COLOR = (43, 49, 59)
  TEXT_COLOR = (235, 239, 245)
  MUTED_COLOR = (145, 155, 170)
  GREEN = (90, 210, 135)
  RED = (90, 90, 230)
  BLUE = (220, 165, 85)
  YELLOW = (70, 190, 245)

  def __init__(self):
    self.blur_enabled = True
    self.detection_enabled = True

    self.buttons = {}
    self.icon_manager = IconManager()

  def on_mouse(self, event, x, y, flags, param):
    if event != cv2.EVENT_LBUTTONDOWN:
      return

    for name, (x1, y1, x2, y2) in self.buttons.items():
      if x1 <= x <= x2 and y1 <= y <= y2:
        if name == "blur":
          self.blur_enabled = not self.blur_enabled

        elif name == "detection":
          self.detection_enabled = not self.detection_enabled

        break

  def _text(self, image, text, x, y, scale=0.55, color=None, thickness=1):
    cv2.putText(image, str(text), (x, y), cv2.FONT_HERSHEY_SIMPLEX, scale, color or self.TEXT_COLOR, thickness, cv2.LINE_AA)

  def _draw_card(self, image, y, height=90):
    cv2.rectangle(image, (15, y), (self.WIDTH - 15, y + height), self.SECTION_COLOR, -1, cv2.LINE_AA)
  
  
  def _draw_toggle(self, image, name, label, y, enabled):
    x1 = 15
    x2 = self.WIDTH - 15
    height = 54

    icon_name = "blur" if name == "blur" else "plant"

    self.buttons[name] = (x1, y, x2, y + height)

    color = self.GREEN if enabled else self.RED
    status = "ON" if enabled else "OFF"
    toggle_x = self.WIDTH - 83

    self._draw_card(image, y, height)
    self.icon_manager.draw(image, icon_name, 30, y + 16)
    self._text(image, label, 65, y + 34)

    cv2.circle(image, (toggle_x, y + 27), 7, color, -1, cv2.LINE_AA)

    self._text(image, status, toggle_x + 13, y + 32, scale=0.42, color=color, thickness=2)

  def _draw_brightness(self, image, y, brightness):
    self._draw_card(image, y, 100)

    if brightness < 25:
      status = "LOW LIGHT"
      color = self.RED
    elif brightness < 55:
      status = "MODERATE"
      color = self.YELLOW
    else:
      status = "GOOD LIGHT"
      color = self.GREEN

    self.icon_manager.draw(image, "lighting", 30, y + 10)
    self._text(image, "LIGHTING", 65, y + 25, 0.45, self.MUTED_COLOR)
    self._text(image, f"{brightness:.1f}%", 30, y + 58, 0.85, color, 2)
    self._text(image, status, 145, y + 57, 0.42, color)

    bar_x = 30
    bar_y = y + 75
    bar_width = self.WIDTH - 60

    cv2.rectangle(image, (bar_x, bar_y), (bar_x + bar_width, bar_y + 8), (65, 72, 83), -1)

    filled = int(bar_width * np.clip(brightness / 100, 0, 1))

    cv2.rectangle(image, (bar_x, bar_y), (bar_x + filled, bar_y + 8), color, -1)

  def _draw_metric(self, image, label, value, y):
    self._text(image, label, 30, y, 0.46, self.MUTED_COLOR)
    self._text(image, value, 190, y, 0.55, self.TEXT_COLOR, 2)

  def render(self, height, brightness=0, camera_fps=0, pipeline_fps=0, plant_count=0, camera_online=True):
    panel = np.full((height, self.WIDTH, 3), self.BG_COLOR, dtype=np.uint8)

    self.buttons.clear()
    self._text(panel, "VISION", 25, 40, 0.9, self.TEXT_COLOR, 2)
    self._text(panel, "CONTROL PANEL", 25, 65, 0.42, self.MUTED_COLOR)

    cv2.line(panel, (20, 85), (self.WIDTH - 20, 85), (65, 72, 83), 1)

    status_color = self.GREEN if camera_online else (145, 155, 170)
    status_text = "CAMERA ONLINE" if camera_online else "CAMERA OFFLINE"
    cv2.circle(panel, (30, 112), 5, status_color, -1)
    self._text(panel, status_text, 45, 117, 0.45, status_color)
    self._text(panel, "CONTROLS", 25, 158, 0.45, self.MUTED_COLOR)
    self._draw_toggle(panel, "blur", "Background Blur", 175, self.blur_enabled)
    self._draw_toggle(panel, "detection", "Plant Detection", 238, self.detection_enabled)
    self._text(panel, "ENVIRONMENT", 25, 315, 0.45, self.MUTED_COLOR)
    self._draw_brightness(panel, 330, brightness)
    self._text(panel, "PERFORMANCE", 25, 460, 0.45, self.MUTED_COLOR)
    self._draw_card(panel, 475, 130)
    self._draw_metric(panel, "CAM FPS", f"{camera_fps:.1f}", 545)
    self._draw_metric(panel, "PIPE FPS", f"{pipeline_fps:.1f}", 580)
    self._draw_metric(panel, "PLANTS", str(plant_count), 615)

    cv2.line(panel, (20, height - 45), (self.WIDTH - 20, height - 45), (65, 72, 83), 1)

    self._text(panel, "VISION WORKER  |  Q - EXIT", 25, height - 20, 0.36, self.MUTED_COLOR)

    return panel
