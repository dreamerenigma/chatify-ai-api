import os
from pathlib import Path
from dotenv import load_dotenv


BASE_DIR = Path(__file__).resolve().parent

load_dotenv(BASE_DIR / ".env")

class Config:
  CAMERA_INDEX = int(os.getenv("CAMERA_INDEX", "0"))
  CAMERA_WIDTH = int(os.getenv("CAMERA_WIDTH", "1920"))
  CAMERA_HEIGHT = int(os.getenv("CAMERA_HEIGHT", "1080"))
  CAMERA_FPS = int(os.getenv("CAMERA_FPS", "30"))
  CAMERA_BACKEND = os.getenv("CAMERA_BACKEND", "DSHOW")
  CAMERA_FOURCC = os.getenv("CAMERA_FOURCC", "MJPG")
  YOLO_MODEL = os.getenv("YOLO_MODEL", "yolo11n.pt")
  YOLO_CONFIDENCE = float(os.getenv("YOLO_CONFIDENCE", "0.5"))
  DEBUG = os.getenv("DEBUG", "true").lower() == "true"
