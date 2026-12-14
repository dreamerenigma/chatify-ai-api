import cv2
import numpy as np


def rounded_mask(width, height, radius):
  """Создаёт антиалиас-маску скруглённого прямоугольника."""

  scale = 3
  mask = np.zeros((height * scale, width * scale), dtype=np.uint8)
  r = radius * scale

  cv2.rectangle(mask, (r, 0), (width * scale - r, height * scale), 255, -1)
  cv2.rectangle(mask, (0, r), (width * scale, height * scale - r),  255, -1)

  for cx, cy in [(r, r), (width * scale - r, r), (r, height * scale - r), (width * scale - r, height * scale - r)]:
    cv2.circle(mask, (cx, cy), r, 255, -1)

  return cv2.resize(mask,(width, height), interpolation=cv2.INTER_AREA)


def draw_rounded_image(canvas, image, x, y, width, height, radius=20, border_color=(75, 85, 100), border_thickness=2, background_color=(22, 26, 33)):
    """
    Размещает изображение в карточке со скруглёнными углами
    и обводкой.
    """

    image = cv2.resize(image, (width, height), interpolation=cv2.INTER_AREA )

    canvas_height, canvas_width = canvas.shape[:2]

    if x < 0 or y < 0:
      return

    if x + width > canvas_width or y + height > canvas_height:
      return

    card = np.full((height, width, 3), background_color, dtype=np.uint8)
    mask = rounded_mask(width, height, radius)
    alpha = mask[:, :, None].astype(np.float32) / 255.0
    region = canvas[y:y + height, x:x + width]

    blended = (image.astype(np.float32) * alpha + card.astype(np.float32) * (1.0 - alpha))

    region[:] = blended.astype(np.uint8)

    draw_rounded_outline(canvas,x,y,width,height,radius,border_color,border_thickness
)


def draw_rounded_outline(image, x, y, width, height, radius, color, thickness=2):
  """Рисует скруглённую рамку."""

  r = radius
  
  cv2.line(image, (x + r, y), (x + width - r, y), color, thickness, cv2.LINE_AA)
  cv2.line(image, (x + r, y + height - 1), (x + width - r, y + height - 1), color, thickness, cv2.LINE_AA)
  cv2.line(image, (x, y + r), (x, y + height - r), color, thickness, cv2.LINE_AA)
  cv2.line(image, (x + width - 1, y + r), (x + width - 1, y + height - r), color, thickness, cv2.LINE_AA)

  corners = [
    ((x + r, y + r), 180, 270),
    ((x + width - r - 1, y + r), 270, 360),
    ((x + width - r - 1, y + height - r - 1), 0, 90),
    ((x + r, y + height - r - 1), 90, 180),
  ]

  for center, start, end in corners:
    cv2.ellipse(image, center, (r, r), 0, start, end, color, thickness, cv2.LINE_AA)
