import cv2

from app.camera import Camera


def main():
  camera = Camera()
  window_name = "Chatify AI - Logitech C922"

  try:
    camera.start()

    cv2.namedWindow(window_name, cv2.WINDOW_NORMAL)

    print("[Worker] Camera preview started")
    print("[Worker] Press Q to exit")

    while True:
      frame = camera.read()

      if frame is None:
        print("[Worker] Failed to capture frame")
        break

      cv2.imshow(window_name, frame)

      key = cv2.waitKey(10) & 0xFF

      if key in (ord("q"), ord("Q")):
        print("[Worker] Exit requested")
        break

      if cv2.getWindowProperty(window_name, cv2.WND_PROP_VISIBLE) < 1:
        break

  except KeyboardInterrupt:
    print("\n[Worker] Interrupted")

  except Exception as error:
    print(f"[Worker] Error: {error}")

  finally:
    camera.release()
    cv2.destroyAllWindows()
    print("[Worker] Camera stopped")


if __name__ == "__main__":
  main()
