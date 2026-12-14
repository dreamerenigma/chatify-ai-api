
import cv2
import numpy as np

from ultralytics import YOLO


class BackgroundRemover:
    """Оставляет человека, кресло и растения чёткими."""

    MODEL_NAME = "yolo11n-seg.pt"

    PERSON_CLASS_ID = 0
    CHAIR_CLASS_ID = 56

    def __init__(self):
        print("[Background] Loading segmentation model...")

        self.model = YOLO(self.MODEL_NAME)
        self.device = "cpu"

        self.confidence = 0.25
        self.blur_strength = 18

        print(f"[Background] Model loaded: {self.MODEL_NAME}")

    def process(self, frame, plant_detections=None):
        height, width = frame.shape[:2]

        results = self.model.predict(
            source=frame,
            classes=[self.PERSON_CLASS_ID, self.CHAIR_CLASS_ID],
            conf=self.confidence,
            device=self.device,
            retina_masks=True,
            verbose=False
        )

        mask = np.zeros((height, width), dtype=np.uint8)

        person_detected = False
        chair_detected = False
        plant_detected = False

        for result in results:
            if result.boxes is None or result.masks is None:
                continue

            for index, box in enumerate(result.boxes):
                class_id = int(box.cls[0].item())

                if index >= len(result.masks.xy):
                    continue

                polygon = result.masks.xy[index]

                if len(polygon) < 3:
                    continue

                polygon = np.round(polygon).astype(np.int32)

                cv2.fillPoly(mask, [polygon], 255)

                if class_id == self.PERSON_CLASS_ID:
                    person_detected = True

                elif class_id == self.CHAIR_CLASS_ID:
                    chair_detected = True

        # Добавляем растения в маску.
        for detection in plant_detections or []:
            bbox = detection.get("bbox")

            if not bbox or len(bbox) < 4:
                continue

            x1, y1, x2, y2 = map(int, bbox)

            x1 = max(0, min(x1, width - 1))
            y1 = max(0, min(y1, height - 1))
            x2 = max(0, min(x2, width - 1))
            y2 = max(0, min(y2, height - 1))

            if x2 <= x1 or y2 <= y1:
                continue

            cv2.rectangle(
                mask,
                (x1, y1),
                (x2, y2),
                255,
                thickness=-1
            )

            plant_detected = True

        # Зона интереса — нижняя и центральная часть изображения.
        zone_x1 = int(width * 0.10)
        zone_y1 = int(height * 0.30)
        zone_x2 = int(width * 0.90)
        zone_y2 = height

        cv2.rectangle(
            mask,
            (zone_x1, zone_y1),
            (zone_x2, zone_y2),
            255,
            thickness=-1
        )

        coverage = np.count_nonzero(mask) / mask.size * 100

        if coverage == 0:
            return cv2.GaussianBlur(
                frame,
                (0, 0),
                sigmaX=self.blur_strength
            )

        kernel = np.ones((5, 5), np.uint8)

        mask = cv2.dilate(mask, kernel, iterations=1)

        alpha = cv2.GaussianBlur(
            mask,
            (0, 0),
            sigmaX=3
        )

        alpha = alpha.astype(np.float32) / 255.0
        alpha = alpha[:, :, np.newaxis]

        blurred = cv2.GaussianBlur(
            frame,
            (0, 0),
            sigmaX=self.blur_strength,
            sigmaY=self.blur_strength
        )

        output = (
            frame.astype(np.float32) * alpha
            + blurred.astype(np.float32) * (1.0 - alpha)
        )

        return np.clip(output, 0, 255).astype(np.uint8)
