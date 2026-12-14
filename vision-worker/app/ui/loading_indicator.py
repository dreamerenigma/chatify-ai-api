import math

from PySide6.QtCore import Qt, QTimer, QRectF
from PySide6.QtGui import QPainter, QColor
from PySide6.QtWidgets import QWidget


class LoadingIndicator(QWidget):
  PETAL_COUNT = 12

  def __init__(self, parent=None):
    super().__init__(parent)

    self.phase = 0.0
    self.status = "INITIALIZING CAMERA"

    self.setMinimumSize(220, 190)
    self.setAttribute(Qt.WidgetAttribute.WA_TranslucentBackground)

    self.timer = QTimer(self)
    self.timer.timeout.connect(self._update_animation)
    self.timer.start(30)
    
  def _update_animation(self):
      self.phase = (self.phase + 0.045) % (2 * math.pi)
      self.update()

  def set_status(self, status):
    self.status = status.upper()
    self.update()

  def paintEvent(self, event):
    painter = QPainter(self)

    painter.setRenderHint(QPainter.RenderHint.Antialiasing)

    center_x = self.width() / 2
    center_y = self.height() / 2 - 15

    step = (2 * math.pi) / self.PETAL_COUNT
    active_index = int(self.phase / step) % self.PETAL_COUNT
    progress = (self.phase % step) / step
    
    movement = math.sin(progress * math.pi)

    base_radius = 34
    petal_width = 10
    petal_height = 23

    for i in range(self.PETAL_COUNT):
      angle = (-90 + i * (360 / self.PETAL_COUNT))

      is_active = i == active_index

      offset = 0

      if is_active:
        offset = movement * 13

      radius = base_radius + offset

      x = center_x + math.cos(math.radians(angle)) * radius
      y = center_y + math.sin(math.radians(angle)) * radius

      painter.save()

      painter.translate(x, y)
      painter.rotate(angle + 90)

      if is_active:
        alpha = int(255 - movement * 75)
        color = QColor(90, 218, 135, alpha)
      else:
        color = QColor("#657283")

      painter.setPen(Qt.PenStyle.NoPen)
      painter.setBrush(color)

      painter.drawEllipse(QRectF(-petal_width / 2, -petal_height / 2, petal_width, petal_height))
      painter.restore()

    painter.setPen(Qt.PenStyle.NoPen)
    painter.setBrush(QColor("#5ADA87"))
    
    painter.drawEllipse(QRectF(center_x - 7, center_y - 7, 14, 14))
    painter.setPen(QColor("#B8C1CE"))

    font = painter.font()
    font.setPixelSize(11)
    font.setBold(True)

    painter.setFont(font)
    painter.drawText(QRectF(0, center_y + 65, self.width(), 25), Qt.AlignmentFlag.AlignCenter, self.status)
    
    painter.end()
