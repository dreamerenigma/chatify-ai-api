import cv2
import numpy as np
import time
import ctypes

from pathlib import Path
from app.camera import Camera
from app.detector import PlantDetector
from app.background_remover import BackgroundRemover
from app.ui.drawing import draw_rounded_image
from app.ui.control_panel import ControlPanel

SIDEBAR_WIDTH = 300
OUTER_PADDING = 20
PANEL_GAP = 16
BACKGROUND = (18, 21, 28)

def main():
  window_name = "Vision Studio"

  camera = Camera(device_index=0, width=1280, height=720, fps=60)

  camera_start = time.perf_counter()
  camera.start()
  print(f"[Timing] Camera startup: {time.perf_counter() - camera_start:.2f}s")

  detector = PlantDetector()
  background_remover = BackgroundRemover()

  print("[Worker] Warming up YOLO models...")

  dummy_frame = np.zeros((360, 640, 3), dtype=np.uint8)

  warmup_start = time.perf_counter()

  detector.model.predict(source=dummy_frame, device=detector.device, verbose=False)

  print(f"[Timing] Plant detector warm-up: " f"{time.perf_counter() - warmup_start:.2f}s")

  warmup_start = time.perf_counter()

  background_remover.model.predict(source=dummy_frame, classes=[0, 56], device=background_remover.device, verbose=False)

  print(f"[Timing] Background segmentation warm-up: " f"{time.perf_counter() - warmup_start:.2f}s")
  print("[Worker] Models ready")

  DETECTION_WIDTH = 640
  DETECTION_HEIGHT = 360
  DETECTION_INTERVAL = 0.2

  last_detection_time = 0.0
  detections = []

  pipeline_fps = 0.0
  frame_counter = 0
  fps_start_time = time.perf_counter()

  cv2.namedWindow(window_name, cv2.WINDOW_NORMAL)
  cv2.resizeWindow(window_name, 1580, 720)
  
  set_title_bar_color(window_name)
  
  set_window_icon(window_name, "../assets/icons/app.ico")
    
  panel = ControlPanel()
  cv2.setMouseCallback(window_name, panel.on_mouse)

  print("[Worker] Vision pipeline started")
  print("[Worker] Camera: Media Foundation")
  print("[Worker] Plant detection: YOLO + ByteTrack")
  print("[Worker] Background segmentation: YOLO11n-seg")
  print("[Worker] Detection interval: 5 FPS")
  print("[Worker] Press Q or ESC to exit")

  try:
    while True:
      frame = camera.read()

      if frame is None:
        continue

      current_time = time.perf_counter()

      gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
      small_gray = cv2.resize(gray, (160, 90))
      brightness = float(small_gray.mean() / 255.0 * 100)

      if (panel.detection_enabled and current_time - last_detection_time >= DETECTION_INTERVAL):
        small_frame = cv2.resize(frame, (DETECTION_WIDTH, DETECTION_HEIGHT), interpolation=cv2.INTER_AREA)
        small_detections = detector.track(small_frame)

        scale_x = frame.shape[1] / DETECTION_WIDTH
        scale_y = frame.shape[0] / DETECTION_HEIGHT

        detections = []

        for detection in small_detections:
          detection = detection.copy()
          
          x1, y1, x2, y2 = detection["bbox"]

          detection["bbox"] = [int(x1 * scale_x), int(y1 * scale_y), int(x2 * scale_x), int(y2 * scale_y)]
          detections.append(detection)

        last_detection_time = current_time

      elif not panel.detection_enabled:
        detections = []

      if panel.blur_enabled:
        preview = background_remover.process(frame, plant_detections=detections)
      else:
        preview = frame.copy()

      if panel.detection_enabled:
        preview = detector.draw_detections(preview, detections)

      frame_counter += 1
      elapsed = current_time - fps_start_time

      if elapsed >= 1.0:
        pipeline_fps = frame_counter / elapsed
        frame_counter = 0
        fps_start_time = current_time

      camera_fps = camera.get_fps()
      
      sidebar = panel.render(
        height=frame.shape[0],
        brightness=brightness,
        camera_fps=camera_fps,
        pipeline_fps=pipeline_fps,
        plant_count=len(detections),
        camera_online=True
      )

      frame_height, frame_width = preview.shape[:2]

      output_height = frame_height + OUTER_PADDING * 2
      output_width = (SIDEBAR_WIDTH + PANEL_GAP + frame_width + OUTER_PADDING * 2)
      output = np.full((output_height, output_width, 3), BACKGROUND, dtype=np.uint8)
      
      sidebar_x = OUTER_PADDING
      sidebar_y = OUTER_PADDING

      output[sidebar_y:sidebar_y + frame_height, sidebar_x:sidebar_x + SIDEBAR_WIDTH] = sidebar
      
      video_x = OUTER_PADDING + SIDEBAR_WIDTH + PANEL_GAP
      video_y = OUTER_PADDING

      draw_rounded_image(
        canvas=output,
        image=preview,
        x=video_x,
        y=video_y,
        width=frame_width,
        height=frame_height,
        radius=22,
        border_color=(65, 78, 96),
        border_thickness=2
      )

      cv2.imshow(window_name, output)
      
      key = cv2.waitKey(1) & 0xFF

      if key == ord("q") or key == 27:
        break

      if cv2.getWindowProperty(window_name, cv2.WND_PROP_VISIBLE) < 1:
        break

  except KeyboardInterrupt:
    print("\n[Worker] Interrupted by user")

  finally:
    camera.stop()
    cv2.destroyAllWindows()
    print("[Worker] Vision pipeline stopped")

def set_title_bar_color(window_name):
  hwnd = ctypes.windll.user32.FindWindowW(None, window_name)

  if not hwnd:
    return

  DWMWA_USE_IMMERSIVE_DARK_MODE = 20
  DWMWA_CAPTION_COLOR = 35
  DWMWA_TEXT_COLOR = 36

  dwm = ctypes.windll.dwmapi
  caption_color = ctypes.c_int(0x1E222A)
  text_color = ctypes.c_int(0xFFFFFF)

  dwm.DwmSetWindowAttribute(hwnd, DWMWA_CAPTION_COLOR, ctypes.byref(caption_color), ctypes.sizeof(caption_color))
  dwm.DwmSetWindowAttribute(hwnd, DWMWA_TEXT_COLOR, ctypes.byref(text_color), ctypes.sizeof(text_color))

def set_window_icon(window_name, icon_path):
  hwnd = ctypes.windll.user32.FindWindowW(None, window_name)

  if not hwnd:
    return

  IMAGE_ICON = 1
  LR_LOADFROMFILE = 0x0010
  WM_SETICON = 0x0080
  ICON_SMALL = 0
  ICON_BIG = 1

  user32 = ctypes.windll.user32

  icon = user32.LoadImageW(None, str(Path(icon_path).resolve()), IMAGE_ICON, 0, 0, LR_LOADFROMFILE)

  if icon:
    user32.SendMessageW(hwnd, WM_SETICON, ICON_SMALL, icon)
    user32.SendMessageW(hwnd, WM_SETICON, ICON_BIG, icon)

if __name__ == "__main__":
  main()
