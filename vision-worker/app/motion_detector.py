import cv2
import time


class MotionDetector:
  def __init__(self, min_area=900, history=300, var_threshold=32, event_cooldown=1.0, warmup_frames=30):
    self.min_area = min_area
    self.event_cooldown = event_cooldown
    self.warmup_frames = warmup_frames

    self.background_subtractor = cv2.createBackgroundSubtractorMOG2(history=history, varThreshold=var_threshold,detectShadows=True)

    self.frame_count = 0
    self.motion_detected = False
    self.previous_motion = False
    self.event_count = 0
    self.last_event_time = 0.0

  def detect(self, frame):
    """
      Detect moving objects.

      Returns:
        motion_detected: bool
        boxes: list of bounding boxes
        event_count: int
    """

    self.frame_count += 1

    # Convert frame to grayscale.
    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)

    # Reduce image noise.
    blurred = cv2.GaussianBlur(gray, (5, 5), 0)

    # Extract foreground mask.
    mask = self.background_subtractor.apply(blurred, learningRate=-1 if self.frame_count <= self.warmup_frames else 0.001,
    )

    # Remove shadows.
    _, mask = cv2.threshold( mask, 200, 255, cv2.THRESH_BINARY)

    # Remove small noise.
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))

    mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, kernel)

    mask = cv2.dilate(mask, kernel, iterations=2)

    # Find moving areas.
    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

    boxes = []

    frame_area = frame.shape[0] * frame.shape[1]
    min_area = max(self.min_area, frame_area * 0.001)

    for contour in contours:
      area = cv2.contourArea(contour)

      if area < min_area:
        continue

      x, y, w, h = cv2.boundingRect(contour)

      boxes.append((x, y, w, h))

    motion_detected = len(boxes) > 0
    current_time = time.perf_counter()

    # Count only transitions from idle to motion.
    if motion_detected and not self.previous_motion:
      if current_time - self.last_event_time >= self.event_cooldown:
        self.event_count += 1
        self.last_event_time = current_time

    self.previous_motion = motion_detected
    self.motion_detected = motion_detected

    # Ignore detections during initial background calibration.
    if self.frame_count <= self.warmup_frames:
      return False, [], self.event_count

    return motion_detected, boxes, self.event_count

  def reset(self):
    """Reset detector state and background model."""

    self.background_subtractor = cv2.createBackgroundSubtractorMOG2(history=300, varThreshold=32, detectShadows=True)

    self.frame_count = 0
    self.motion_detected = False
    self.previous_motion = False
    self.event_count = 0
    self.last_event_time = 0.0
