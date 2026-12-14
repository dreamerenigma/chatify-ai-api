import cv2

from PySide6.QtCore import QThread, Signal
from PySide6.QtGui import QImage
from app.camera import Camera


class CameraWorker(QThread):
  frame_ready = Signal(QImage)
  camera_error = Signal(str)

  def __init__(self, parent=None):
    super().__init__(parent)

    self.camera = None
    self.running = False

  def run(self):
    try:
      self.camera = Camera(device_index=0, width=1280, height=720, fps=60)

      self.camera.start()
      self.running = True

      while self.running and not self.isInterruptionRequested():
        frame = self.camera.read()

        if frame is None:
          self.msleep(5)
          continue

        rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        height, width, channels = rgb.shape
        image = QImage(rgb.data, width, height, channels * width, QImage.Format.Format_RGB888).copy()
        
        self.frame_ready.emit(image)

    except Exception as error:
      self.camera_error.emit(str(error))

    finally:
      self.running = False

      if self.camera is not None:
        self.camera.stop()
        self.camera = None

  def stop(self):
    self.running = False
    self.requestInterruption()
    self.wait(3000)
