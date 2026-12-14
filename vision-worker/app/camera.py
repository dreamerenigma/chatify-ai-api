import cv2
import time


class Camera:
  def __init__(self, device_index=0, width=1280, height=720, fps=60):
    self.device_index = device_index
    self.width = width
    self.height = height
    self.target_fps = fps

    self.cap = None

    self.frames_read = 0
    self.fps = 0.0
    self._fps_frames = 0
    self._fps_started_at = 0.0

  def start(self):
    total_start = time.perf_counter()

    if self.cap is not None and self.cap.isOpened():
      return

    step_start = time.perf_counter()
    self.cap = cv2.VideoCapture(self.device_index, cv2.CAP_MSMF)
    print(f"[Timing] VideoCapture(): {time.perf_counter() - step_start:.2f}s")

    if not self.cap.isOpened():
      self.cap.release()
      self.cap = None
      raise RuntimeError(f"Cannot open camera: {self.device_index}")

    step_start = time.perf_counter()
    self.cap.set(cv2.CAP_PROP_FOURCC, cv2.VideoWriter_fourcc(*"MJPG"))
    print(f"[Timing] Set FOURCC: {time.perf_counter() - step_start:.2f}s")

    step_start = time.perf_counter()
    self.cap.set(cv2.CAP_PROP_FRAME_WIDTH, self.width)
    self.cap.set(cv2.CAP_PROP_FRAME_HEIGHT, self.height)
    print(f"[Timing] Set resolution: {time.perf_counter() - step_start:.2f}s")

    step_start = time.perf_counter()
    self.cap.set(cv2.CAP_PROP_FPS, self.target_fps)
    print(f"[Timing] Set FPS: {time.perf_counter() - step_start:.2f}s")

    self.frames_read = 0
    self._fps_frames = 0
    self.fps = 0.0
    self._fps_started_at = time.perf_counter()

    print("[Camera] Backend:", self.cap.getBackendName())
    print(f"[Camera] Requested: {self.width}x{self.height} @ {self.target_fps} FPS")
    print(f"[Timing] Total camera startup: {time.perf_counter() - total_start:.2f}s")

  def read(self):
    if self.cap is None or not self.cap.isOpened():
      return None

    ok, frame = self.cap.read()

    if not ok or frame is None:
      return None

    self.frames_read += 1
    self._fps_frames += 1

    now = time.perf_counter()
    elapsed = now - self._fps_started_at

    if elapsed >= 1.0:
      self.fps = self._fps_frames / elapsed
      self._fps_frames = 0
      self._fps_started_at = now

    return frame

  def get_fps(self):
    """Фактический FPS чтения кадров."""
    return self.fps

  def stop(self):
    if self.cap is not None:
      self.cap.release()
      self.cap = None

    print("[Camera] Released")
