import cv2
import numpy as np
import time
import threading
import psutil

from PySide6.QtCore import QThread, Signal
from PySide6.QtGui import QImage
from app.camera import Camera
from app.detector import PlantDetector
from app.background_remover import BackgroundRemover
from app.motion_detector import MotionDetector


class VisionWorker(QThread):
  frame_ready = Signal(QImage)
  metrics_updated = Signal(float, float, int, float, float, float)
  camera_status_changed = Signal(bool)
  error_occurred = Signal(str)
  loading_status_changed = Signal(str)
  motion_status_changed = Signal(bool)
  motion_metrics_updated = Signal(int)

  def __init__(self, parent=None):
    super().__init__(parent)

    self.camera = None
    self.detector = None
    self._motion_enabled = True
    self.background_remover = None

    self._lock = threading.Lock()

    self._blur_enabled = True
    self._detection_enabled = True

    self.detection_interval = 0.2
    
    self._camera_ready = False
    
  def set_motion_enabled(self, enabled):
    with self._lock:
      self._motion_enabled = enabled

  # -----------------------------------------------
  # CONTROL SETTINGS
  # -----------------------------------------------
  def set_blur_enabled(self, enabled):
    with self._lock:
      self._blur_enabled = enabled

  def set_detection_enabled(self, enabled):
    with self._lock:
      self._detection_enabled = enabled

  def _get_settings(self):
    with self._lock:
      return (self._blur_enabled, self._detection_enabled, self._motion_enabled)

  # -----------------------------------------------
  # MAIN WORKER
  # -----------------------------------------------
  def run(self):
    cpu_count = psutil.cpu_count(logical=True) or 1
    
    self._camera_ready = False
    self.camera_status_changed.emit(False)
    
    detections = []
    last_detection_time = 0.0

    frame_counter = 0
    fps_start_time = time.perf_counter()
    pipeline_fps = 0.0

    last_metrics_time = 0.0
    
    process = psutil.Process()
    process.cpu_percent(interval=None)

    latency_ms = 0.0
    cpu_usage = process.cpu_percent(interval=None) / cpu_count

    try:
      self.loading_status_changed.emit("INITIALIZING CAMERA")
      
      print("[Worker] Initializing camera...")

      self.camera = Camera(device_index=0, width=1280, height=720, fps=60)
      self.camera.start()
      
      self.loading_status_changed.emit("LOADING AI MODELS")

      print("[Worker] Initializing YOLO models...")

      self.detector = PlantDetector()
      self.background_remover = BackgroundRemover()
      
      self.motion_detector = MotionDetector(min_area=900, history=300, var_threshold=32, event_cooldown=1.0, warmup_frames=30)

      print("[Worker] Motion detector initialized")
            
      self.loading_status_changed.emit("WARMING UP MODELS")

      print("[Worker] Warming up models...")

      dummy_frame = np.zeros((360, 640, 3), dtype=np.uint8)

      self.detector.model.predict(source=dummy_frame, device=self.detector.device, verbose=False)

      self.background_remover.model.predict(source=dummy_frame, classes=[0, 56], device=self.background_remover.device, verbose=False)
      
      self.loading_status_changed.emit("STARTING VISION PIPELINE")

      print("[Worker] Vision pipeline ready")

      while not self.isInterruptionRequested():
        frame = self.camera.read()
        
        if frame is None:
          self.msleep(2)
          continue
        
        processing_start = time.perf_counter()

        blur_enabled, detection_enabled, motion_enabled = self._get_settings()
        
        # --------------------------------
        # MOTION DETECTION
        # --------------------------------
        if motion_enabled:
          motion_detected, motion_boxes, motion_events = (self.motion_detector.detect(frame))
        else:
          motion_detected = False
          motion_boxes = []
          motion_events = self.motion_detector.event_count

        self.motion_status_changed.emit(motion_detected)
        self.motion_metrics_updated.emit(motion_events)
        
        current_time = time.perf_counter()

        # -----------------------------------
        # BRIGHTNESS
        # -----------------------------------
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        small_gray = cv2.resize(gray,(160, 90), interpolation=cv2.INTER_AREA)
        brightness = float(small_gray.mean() / 255.0 * 100)

        # -----------------------------------
        # PLANT DETECTION
        # -----------------------------------
        if detection_enabled:
          if (current_time - last_detection_time >= self.detection_interval):
            small_frame = cv2.resize(frame, (640, 360), interpolation=cv2.INTER_AREA)
            small_detections = self.detector.track(small_frame)

            scale_x = frame.shape[1] / 640
            scale_y = frame.shape[0] / 360

            detections = []

            for detection in small_detections:
              detection = detection.copy()
              x1, y1, x2, y2 = detection["bbox"]
              detection["bbox"] = [int(x1 * scale_x), int(y1 * scale_y), int(x2 * scale_x), int(y2 * scale_y)]
              detections.append(detection)

            last_detection_time = current_time

        else:
          detections = []

        # -----------------------------------
        # BACKGROUND BLUR
        # -----------------------------------
        if blur_enabled:
          preview = self.background_remover.process(frame, plant_detections=detections)
        else:
          preview = frame.copy()

        # -----------------------------------
        # DRAW PLANT DETECTIONS
        # -----------------------------------
        if detection_enabled and detections:
          overlay = preview.copy()

          plant_color = (90, 218, 135)
          fill_alpha = 0.18

          for detection in detections:
            x1, y1, x2, y2 = map(int, detection["bbox"])
            cv2.rectangle(overlay, (x1, y1), (x2, y2), plant_color, thickness=-1)

          preview = cv2.addWeighted(overlay, fill_alpha, preview,1.0 - fill_alpha, 0)

          for detection in detections:
            x1, y1, x2, y2 = map(int, detection["bbox"])
            cv2.rectangle(preview, (x1, y1), (x2, y2), plant_color, 2)
            cv2.putText(preview, "PLANT", (x1, max(20, y1 - 8)), cv2.FONT_HERSHEY_SIMPLEX, 0.55, plant_color, 2, cv2.LINE_AA)
          
        # --------------------------------
        # MOTION VISUALIZATION
        # --------------------------------
        if motion_enabled and motion_boxes:
          overlay = preview.copy()

          motion_color = (0, 255, 255)  # Yellow, BGR
          fill_alpha = 0.18

          # 1. Draw translucent filled areas.
          for x, y, w, h in motion_boxes:
            cv2.rectangle(overlay, (x, y), (x + w, y + h), motion_color, thickness=-1)

          # 2. Blend overlay with original preview.
          preview = cv2.addWeighted(overlay, fill_alpha, preview, 1.0 - fill_alpha, 0)

          # 3. Draw sharp borders and labels.
          for x, y, w, h in motion_boxes:
            cv2.rectangle(preview, (x, y), (x + w, y + h), motion_color, 2)
            cv2.putText(preview, "MOTION", (x, max(20, y - 8)), cv2.FONT_HERSHEY_SIMPLEX, 0.55, motion_color, 2, cv2.LINE_AA)
        
        # -----------------------------------
        # PERFORMANCE METRICS
        # -----------------------------------
        latency_ms = (time.perf_counter() - processing_start) * 1000
        cpu_usage = process.cpu_percent(interval=None) / cpu_count
        
        # -----------------------------------
        # PIPELINE FPS
        # -----------------------------------
        frame_counter += 1

        elapsed = current_time - fps_start_time

        if elapsed >= 1.0:
          pipeline_fps = frame_counter / elapsed

          frame_counter = 0
          fps_start_time = current_time

        camera_fps = self.camera.get_fps()

        # -----------------------------------
        # SEND FRAME TO QT
        # -----------------------------------
        rgb = cv2.cvtColor(preview, cv2.COLOR_BGR2RGB)
        height, width, channels = rgb.shape
        image = QImage(rgb.data, width, height, channels * width,  QImage.Format.Format_RGB888).copy()
        if not self._camera_ready:
          self._camera_ready = True
          self.camera_status_changed.emit(True)
        
        self.frame_ready.emit(image)

        # -----------------------------------
        # SEND METRICS
        # -----------------------------------
        if current_time - last_metrics_time >= 0.2:
          self.metrics_updated.emit(float(camera_fps), float(pipeline_fps), len(detections), float(brightness), float(latency_ms), float(cpu_usage))
          last_metrics_time = current_time

    except Exception as error:
      import traceback

      traceback.print_exc()

      self.error_occurred.emit(str(error))

    finally:
      self.camera_status_changed.emit(False)

      if self.camera is not None:
        self.camera.stop()
        self.camera = None

        print("[Worker] Pipeline stopped")

  def stop(self):
    self.requestInterruption()
    self.wait()