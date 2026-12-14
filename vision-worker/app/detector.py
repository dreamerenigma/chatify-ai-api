from ultralytics import YOLO
from config import Config


class PlantDetector:
  """Обнаруживает горшечные растения на кадрах с камеры."""

  PLANT_CLASS_ID = 58

  def __init__(self):
    print("[Detector] Loading YOLO model...")

    self.model = YOLO(Config.YOLO_MODEL)
    self.device = "cpu"

    print(f"[Detector] Model loaded: {Config.YOLO_MODEL}")
    print(f"[Detector] Device: {self.device}")

  def track(self, frame):
    """Детекция и отслеживание объектов через ByteTrack."""

    results = self.model.track(
      source=frame,
      persist=True,
      tracker="models/bytetrack.yaml",
      classes=[self.PLANT_CLASS_ID],
      conf=Config.YOLO_CONFIDENCE,
      device=self.device,
      verbose=False
    )

    return self._parse_results(results, include_track_id=True)

  def detect(self, frame):
    """Обычная детекция объектов на одном кадре."""

    results = self.model.predict(
      source=frame,
      classes=[self.PLANT_CLASS_ID],
      conf=Config.YOLO_CONFIDENCE,
      device=self.device,
      verbose=False
    )

    return self._parse_results(results)

  def _parse_results(self, results, include_track_id=False):
    """Преобразует результаты YOLO в список обнаружений."""

    detections = []

    for result in results:
      if result.boxes is None:
        continue

      for box in result.boxes:
        class_id = int(box.cls[0].item())
        coordinates = box.xyxy[0].tolist()

        detection = {
          "class_id": class_id,
          "class_name": self.model.names[class_id],
          "confidence": float(box.conf[0].item()),
          "bbox": [int(value) for value in coordinates],
        }

        if include_track_id:
          track_id = None

          if box.id is not None:
            track_id = int(box.id[0].item())

          detection["track_id"] = track_id

        detections.append(detection)

    return detections

  @staticmethod
  def draw_detections(frame, detections):
    """Рисует рамки, confidence и ID с динамическим размером текста."""

    import cv2

    height, width = frame.shape[:2]

    scale = min(width / 1920, height / 1080)

    font = cv2.FONT_HERSHEY_SIMPLEX
    font_scale = max(0.45, 0.7 * scale)
    thickness = max(1, round(2 * scale))
    box_thickness = max(1, round(2 * scale))
    padding = max(4, round(6 * scale))
    text_margin = max(5, round(8 * scale))

    for detection in detections:
      x1, y1, x2, y2 = map(int, detection["bbox"])
      confidence = detection["confidence"]
      track_id = detection.get("track_id")

      if track_id is not None:
        label = f'Plant #{track_id} {confidence:.2f}'
      else:
        label = f'{detection["class_name"]} {confidence:.2f}'

      x1 = max(0, min(x1, width - 1))
      y1 = max(0, min(y1, height - 1))
      x2 = max(0, min(x2, width - 1))
      y2 = max(0, min(y2, height - 1))

      (text_width, text_height), baseline = cv2.getTextSize(label, font, font_scale, thickness)
      
      text_y = y1 - text_margin

      if text_y - text_height - padding < 0:
        text_y = min(height - 1, y1 + text_height + padding + text_margin)

      bg_x1 = x1
      bg_y1 = max(0, text_y - text_height - padding)
      bg_x2 = min(width - 1, x1 + text_width + padding * 2)
      bg_y2 = min(height - 1, text_y + baseline + padding)

      cv2.rectangle(frame, (x1, y1), (x2, y2), (0, 255, 0), box_thickness)
      cv2.rectangle(frame, (bg_x1, bg_y1), (bg_x2, bg_y2), (0, 120, 0), -1)
      cv2.putText(frame, label, (x1 + padding, text_y), font, font_scale, (255, 255, 255), thickness, cv2.LINE_AA)

    return frame
