from pathlib import Path
from app.ui.camera_worker import CameraWorker
from app.ui.vision_worker import VisionWorker
from app.ui.loading_indicator import LoadingIndicator
from PySide6.QtCore import Qt, QSize, Signal
from PySide6.QtGui import QIcon, QPixmap, QTransform
from PySide6.QtWidgets import QStackedLayout, QScrollArea
from PySide6.QtWidgets import (QMainWindow, QWidget, QFrame, QLabel, QPushButton, QVBoxLayout, QHBoxLayout, QProgressBar, QSizePolicy)

class SectionHeader(QFrame):
  clicked = Signal()

  def mousePressEvent(self, event):
    if event.button() == Qt.MouseButton.LeftButton:
      self.clicked.emit()

    super().mousePressEvent(event)


class CollapsibleSection(QWidget):
  def __init__(self, title, content, parent=None):
    super().__init__(parent)

    self.expanded = True

    layout = QVBoxLayout(self)
    layout.setContentsMargins(0, 0, 0, 0)
    layout.setSpacing(10)

    self.header = SectionHeader()
    self.header.setCursor(Qt.CursorShape.PointingHandCursor)

    header_layout = QHBoxLayout(self.header)
    header_layout.setContentsMargins(0, 0, 0, 0)
    header_layout.setSpacing(8)

    self.title_label = QLabel(title)
    self.title_label.setObjectName("sectionTitle")

    self.arrow_icon = QIcon(str(Path(__file__).resolve().parents[3] / "assets" / "icons" / "arrow_drop_down.svg"))

    self.arrow_label = QLabel()
    self.arrow_label.setFixedSize(18, 18)
    self.arrow_label.setAlignment(Qt.AlignmentFlag.AlignCenter)

    self.arrow_pixmap = self.arrow_icon.pixmap(QSize(18, 18))
    self._update_arrow()

    header_layout.addWidget(self.title_label)
    header_layout.addStretch()
    header_layout.addWidget(self.arrow_label)

    self.content = content

    layout.addWidget(self.header)
    layout.addWidget(self.content)

    self.header.clicked.connect(self.toggle)

  def _update_arrow(self):
    angle = 0 if self.expanded else -90

    pixmap = self.arrow_pixmap.transformed(QTransform().rotate(angle), Qt.TransformationMode.SmoothTransformation)

    self.arrow_label.setPixmap(pixmap)

  def toggle(self):
    self.expanded = not self.expanded

    self.content.setVisible(self.expanded)
    self._update_arrow()

    self.updateGeometry()

class MainWindow(QMainWindow):
  WIDTH = 300
  BG_COLOR = "#1E222A"
  SECTION_COLOR = "#2B313B"
  TEXT_COLOR = "#EBEFF5"
  MUTED_COLOR = "#919BAA"
  GREEN = "#5ADA87"
  RED = "#E65A5A"
  YELLOW = "#F5BE46"

  def __init__(self):
    super().__init__()

    self.setWindowTitle("Vision Studio")
    self.setMinimumSize(960, 600)
    self.resize(1440, 850)

    self.project_root = Path(__file__).resolve().parents[3]
    self.icons_dir = self.project_root / "assets" / "icons"

    icon_path = self.icons_dir / "app.ico"
    if icon_path.exists():
      self.setWindowIcon(QIcon(str(icon_path)))

    self._setup_ui()
    self._apply_styles()
    
    self.last_frame = None
    self.vision_worker = VisionWorker(self)
    self.vision_worker.frame_ready.connect(self._update_video_frame)
    self.vision_worker.metrics_updated.connect(self._update_metrics)
    self.vision_worker.camera_status_changed.connect(self.set_camera_status)
    self.vision_worker.error_occurred.connect(self._on_camera_error)
    self.blur_button.toggled.connect(self.vision_worker.set_blur_enabled)
    self.detection_button.toggled.connect(self.vision_worker.set_detection_enabled)
    self.vision_worker.loading_status_changed.connect(self.loading_indicator.set_status)
    self.motion_button.toggled.connect(self.vision_worker.set_motion_enabled)
    self.vision_worker.start()

  def resizeEvent(self, event):
    super().resizeEvent(event)
    self._display_video_frame()

  def closeEvent(self, event):
    if hasattr(self, "vision_worker"):
      self.vision_worker.stop()

    event.accept()

  def _update_metrics(self, camera_fps, pipeline_fps, plant_count, brightness, latency_ms, cpu_usage):
    self.update_metrics(camera_fps, pipeline_fps, plant_count, latency_ms, cpu_usage)
    self.update_brightness(brightness)

  # --------------------------------------------------
  # ICONS
  # --------------------------------------------------
  def _get_icon(self, name):
    icon_path = self.icons_dir / f"{name}.svg"

    if not icon_path.exists():
      print(f"[UI] Icon not found: {icon_path}")
      return QIcon()

    return QIcon(str(icon_path))

  # --------------------------------------------------
  # MAIN UI
  # --------------------------------------------------
  def _setup_ui(self):
    central = QWidget()
    self.setCentralWidget(central)
    self.camera_online = False

    main_layout = QHBoxLayout(central)
    main_layout.setContentsMargins(16, 16, 16, 16)
    main_layout.setSpacing(16)

    sidebar = self._create_sidebar()
    video_area = self._create_video_area()

    # SIDEBAR SCROLL
    sidebar_scroll = QScrollArea()
    sidebar_scroll.setObjectName("sidebarScroll")
    sidebar_scroll.setWidget(sidebar)
    sidebar_scroll.setWidgetResizable(True)
    sidebar_scroll.setFixedWidth(self.WIDTH + 16)
    sidebar_scroll.setHorizontalScrollBarPolicy(Qt.ScrollBarPolicy.ScrollBarAlwaysOff)
    sidebar_scroll.setFrameShape(QFrame.Shape.NoFrame)
    
    main_layout.addWidget(sidebar_scroll)
    main_layout.addWidget(video_area, stretch=1)

  # --------------------------------------------------
  # SIDEBAR
  # --------------------------------------------------
  def _create_sidebar(self):
    sidebar = QFrame()
    sidebar.setObjectName("sidebar")
    sidebar.setFixedWidth(self.WIDTH)

    layout = QVBoxLayout(sidebar)
    layout.setContentsMargins(20, 24, 20, 20)
    layout.setSpacing(0)

    # HEADER
    title = QLabel("VISION")
    title.setObjectName("appTitle")

    subtitle = QLabel("CONTROL PANEL")
    subtitle.setObjectName("subtitle")

    layout.addWidget(title)
    layout.addWidget(subtitle)

    layout.addSpacing(18)
    layout.addWidget(self._separator())

    # CAMERA STATUS
    layout.addSpacing(18)

    self.camera_status_dot = QLabel("●")
    self.camera_status_dot.setStyleSheet(f"color: {self.MUTED_COLOR}; font-size: 17px")

    self.camera_status_text = QLabel("CAMERA OFFLINE")
    self.camera_status_text.setObjectName("cameraStatusText")

    status_layout = QHBoxLayout()
    status_layout.setContentsMargins(0, 0, 0, 0)
    status_layout.setSpacing(7)
    status_layout.setAlignment(Qt.AlignmentFlag.AlignVCenter)

    status_layout.addWidget(self.camera_status_dot)
    status_layout.addWidget(self.camera_status_text)
    status_layout.addStretch()

    layout.addLayout(status_layout)

    # CONTROLS
    layout.addSpacing(28)

    controls_container = QWidget()

    controls_layout = QVBoxLayout(controls_container)
    controls_layout.setContentsMargins(0, 0, 0, 0)
    controls_layout.setSpacing(10)
    
    self.blur_button = self._create_toggle("blur","Background Blur")
    self.detection_button = self._create_toggle("plant", "Plant Detection")
    self.motion_button = self._create_toggle("activity", "Motion Detection")

    controls_layout.addWidget(self.blur_button)
    controls_layout.addWidget(self.detection_button)
    controls_layout.addWidget(self.motion_button)

    self.controls_section = CollapsibleSection("CONTROLS",controls_container)

    layout.addWidget(self.controls_section)

    # ENVIRONMENT
    layout.addSpacing(30)
    brightness_card = self._create_brightness_card()
    self.environment_section = CollapsibleSection("ENVIRONMENT", brightness_card)
    layout.addWidget(self.environment_section)

    # PERFORMANCE
    layout.addSpacing(28)
    performance_card = self._create_performance_card()
    self.performance_section = CollapsibleSection("PERFORMANCE", performance_card)
    layout.addWidget(self.performance_section)
    layout.addStretch()

    # FOOTER
    layout.addSpacing(24)
    layout.addWidget(self._separator())
    layout.addSpacing(24)

    footer = QLabel("VISION WORKER  |  Q - EXIT")
    footer.setObjectName("footer")

    layout.addWidget(footer)

    return sidebar

  def keyPressEvent(self, event):
    if event.key() == Qt.Key.Key_Q:
      self.close()
      return

    super().keyPressEvent(event)

  def _update_video_frame(self, image):
    self.last_frame = image
    
    if self.loading_indicator.isVisible():
      self.loading_indicator.hide()
      
    self._display_video_frame()

  def _display_video_frame(self):
    if self.last_frame is None:
      return

    pixmap = QPixmap.fromImage(self.last_frame)
    scaled_pixmap = pixmap.scaled(self.video_label.size(), Qt.AspectRatioMode.KeepAspectRatio, Qt.TransformationMode.SmoothTransformation)
    self.video_label.setPixmap(scaled_pixmap)

  def _on_camera_error(self, error):
    print(f"[Camera] Error: {error}")
    
    self.set_camera_status(False)
    self.video_label.setText("CAMERA ERROR")

  # --------------------------------------------------
  # TOGGLE BUTTONS
  # --------------------------------------------------
  def _create_toggle(self, icon_name, label):
    button = QPushButton(label)

    button.setObjectName("toggleButton")
    button.setIcon(self._get_icon(icon_name))
    button.setIconSize(QSize(22, 22))
    button.setCheckable(True)
    button.setChecked(True)

    button.setMinimumHeight(64)
    button.setCursor(Qt.CursorShape.PointingHandCursor)

    button.setSizePolicy(QSizePolicy.Policy.Expanding, QSizePolicy.Policy.Fixed)
    button.toggled.connect(lambda checked, btn=button: self._update_toggle_style(btn, checked))

    self._update_toggle_style(button, True)

    return button

  def _update_toggle_style(self, button, enabled):
    button.setProperty("activeState", enabled)
    button.style().unpolish(button)
    button.style().polish(button)
    button.update()

    base_text = button.text().split("  |")[0]
    button.setText(base_text + ("  | ON" if enabled else "  | OFF"))

  # --------------------------------------------------
  # BRIGHTNESS
  # --------------------------------------------------
  def _create_brightness_card(self):
    card = QFrame()
    card.setObjectName("sectionCard")

    layout = QVBoxLayout(card)
    layout.setContentsMargins(15, 12, 15, 12)
    layout.setSpacing(10)

    header = QHBoxLayout()

    icon = QLabel()
    icon.setPixmap(self._get_icon("lighting").pixmap(QSize(22, 22)))

    title = QLabel("LIGHTING")
    title.setObjectName("cardTitle")

    header.addWidget(icon)
    header.addWidget(title)
    header.addStretch()

    layout.addLayout(header)

    values = QHBoxLayout()

    self.brightness_value = QLabel("0.0%")
    self.brightness_value.setObjectName("brightnessValue")

    self.brightness_status = QLabel("LOW LIGHT")
    self.brightness_status.setObjectName("brightnessStatus")

    values.addWidget(self.brightness_value)
    values.addStretch()
    values.addWidget(self.brightness_status)

    layout.addLayout(values)

    self.brightness_bar = QProgressBar()
    self.brightness_bar.setObjectName("brightnessBar")
    self.brightness_bar.setRange(0, 100)
    self.brightness_bar.setValue(0)
    self.brightness_bar.setTextVisible(False)
    self.brightness_bar.setFixedHeight(8)

    layout.addWidget(self.brightness_bar)

    return card

  def update_brightness(self, brightness):
    brightness = max(0, min(100, float(brightness)))

    self.brightness_value.setText(f"{brightness:.1f}%")
    self.brightness_bar.setValue(int(brightness))

    if brightness < 25:
      status = "LOW LIGHT"
      color = self.RED
    elif brightness < 55:
      status = "MODERATE"
      color = self.YELLOW
    else:
      status = "GOOD LIGHT"
      color = self.GREEN

    self.brightness_status.setText(status)
    self.brightness_status.setStyleSheet(f"color: {color}; font-size: 10px; font-weight: 600;")
    self.brightness_value.setStyleSheet(f"color: {color}; font-size: 21px; font-weight: 700;")

    self.brightness_bar.setStyleSheet(f"""
      QProgressBar {{
        background-color: #414853;
        border: none;
        border-radius: 4px;
      }}
      QProgressBar::chunk {{
        background-color: {color};
        border-radius: 4px;
      }}
    """)

  # --------------------------------------------------
  # PERFORMANCE
  # --------------------------------------------------
  def _create_performance_card(self):
    card = QFrame()
    card.setObjectName("sectionCard")

    layout = QVBoxLayout(card)
    layout.setContentsMargins(15, 14, 15, 14)
    layout.setSpacing(15)

    self.camera_fps_label = self._create_metric(layout, "CAMERA FPS", "0.0")
    self.pipeline_fps_label = self._create_metric(layout, "PIPELINE FPS", "0.0")
    
    self.latency_label = self._create_metric(layout, "LATENCY", "0.0 ms")
    self.cpu_usage_label = self._create_metric(layout, "CPU USAGE", "0%")
    
    separator = self._separator()
    layout.addWidget(separator)
    
    self.plant_count_label = self._create_metric(layout, "DETECTED PLANTS", "0")

    return card

  def _create_metric(self, layout, name, value):
    row = QHBoxLayout()

    title = QLabel(name)
    title.setObjectName("metricTitle")

    value_label = QLabel(value)
    value_label.setObjectName("metricValue")

    row.addWidget(title)
    row.addStretch()
    row.addWidget(value_label)

    layout.addLayout(row)

    return value_label

  def update_metrics(self, camera_fps=0, pipeline_fps=0, plant_count=0, latency_ms=0, cpu_usage=0):
    self.camera_fps_label.setText(f"{camera_fps:.1f}")
    self.pipeline_fps_label.setText(f"{pipeline_fps:.1f}")
    self.latency_label.setText(f"{latency_ms:.1f} ms")
    self.cpu_usage_label.setText(f"{cpu_usage:.0f}%")
    self.plant_count_label.setText(str(plant_count))

  # --------------------------------------------------
  # CAMERA STATUS
  # --------------------------------------------------
  def set_camera_status(self, online):
    if online:
      self.camera_status_text.setText("CAMERA ONLINE")
      self.camera_status_dot.setStyleSheet(f"color: {self.GREEN}; font-size: 17px")
      self.camera_status_text.setStyleSheet(f"color: {self.GREEN}")
    else:
      self.camera_status_text.setText("CAMERA OFFLINE")
      self.camera_status_dot.setStyleSheet(f"color: {self.MUTED_COLOR}; font-size: 17px")
      self.camera_status_text.setStyleSheet(f"color: {self.MUTED_COLOR}")
      
  # --------------------------------------------------
  # VIDEO AREA
  # --------------------------------------------------
  def _create_video_area(self):
    container = QFrame()
    container.setObjectName("videoContainer")

    layout = QStackedLayout(container)

    layout.setContentsMargins(12, 12, 12, 12)
    layout.setStackingMode(QStackedLayout.StackingMode.StackAll)

    self.video_label = QLabel()
    self.video_label.setObjectName("videoPreview")
    self.video_label.setAlignment(Qt.AlignmentFlag.AlignCenter)
    self.video_label.setSizePolicy(QSizePolicy.Policy.Expanding, QSizePolicy.Policy.Expanding)

    self.loading_indicator = LoadingIndicator()
    self.loading_indicator.set_status("INITIALIZING CAMERA")
    self.loading_indicator.setMinimumSize(180, 180)

    layout.addWidget(self.video_label)
    layout.addWidget(self.loading_indicator)

    self.loading_indicator.raise_()
    self.loading_indicator.show()

    return container

  # --------------------------------------------------
  # HELPERS
  # --------------------------------------------------
  def _separator(self):
    line = QFrame()
    line.setObjectName("separator")
    line.setFrameShape(QFrame.Shape.HLine)
    return line

  # --------------------------------------------------
  # STYLES
  # --------------------------------------------------
  def _apply_styles(self):
    self.setStyleSheet("""
        QMainWindow {
          background-color: #12151C;
        }
        #sidebar {
          background-color: #1E222A;
          border-radius: 14px;
        }
        #appTitle {
          color: #EBEFF5;
          font-size: 23px;
          font-weight: 800;
        }
        #subtitle {
          color: #919BAA;
          font-size: 11px;
          letter-spacing: 1px;
        }
        #separator {
          background-color: #414853;
          max-height: 1px;
          border: none;
        }
        #cameraOnline {
          color: #5ADA87;
          font-size: 11px;
          font-weight: 600;
        }
        #sectionTitle {
          color: #919BAA;
          font-size: 11px;
          font-weight: 600;
        }
        #toggleButton {
          background-color: #2B313B;
          color: #EBEFF5;
          border: 1px solid #414853;
          border-radius: 9px;
          padding: 0 12px;
          text-align: left;
          font-size: 12px;
          font-weight: 500;
        }
        #toggleButton:hover {
          background-color: #343D49;
        }
        #toggleButton[activeState="true"] {
          border: 1px solid #5ADA87;
          color: #5ADA87;
        }
        #toggleButton[activeState="false"] {
          color: #919BAA;
          border: 1px solid #414853;
        }
        #sectionCard {
          background-color: #2B313B;
          border-radius: 9px;
        }
        #cardTitle {
          color: #919BAA;
          font-size: 10px;
          font-weight: 600;
        }
        #brightnessValue {
          color: #5ADA87;
          font-size: 21px;
          font-weight: 700;
        }
        #brightnessStatus {
          color: #5ADA87;
          font-size: 10px;
          font-weight: 600;
        }
        #metricTitle {
          color: #919BAA;
          font-size: 11px;
        }
        #metricValue {
          color: #EBEFF5;
          font-size: 14px;
          font-weight: 700;
        }
        #footer {
          color: #919BAA;
          font-size: 10px;
        }
        #videoContainer {
          background-color: #1E222A;
          border: none;
          border-radius: 14px;
        }
        #videoPreview {
          background-color: #101319;
          color: #657080;
          border: 1px solid #414853;
          border-radius: 8px;
          font-size: 16px;
          font-weight: 600;
        }
        #cameraStatusText {
          color: #919BAA;
          font-size: 11px;
          font-weight: 600;
        }
        #sidebarScroll {
          background-color: transparent;
          border: none;
        }
        #sidebarScroll QWidget#sidebar {
          background-color: #1E222A;
          border-radius: 14px;
        }
        #sidebarScroll QScrollBar:vertical {
          background: transparent;
          width: 6px;
          margin: 4px 2px 4px 2px;
        }
        #sidebarScroll QScrollBar::handle:vertical {
          background: #414853;
          border-radius: 3px;
          min-height: 30px;
        }
        #sidebarScroll QScrollBar::handle:vertical:hover {
          background: #5ADA87;
        }
        #sidebarScroll QScrollBar::add-line:vertical,
        #sidebarScroll QScrollBar::sub-line:vertical {
          height: 0px;
        }
        #sidebarScroll QScrollBar::add-page:vertical,
        #sidebarScroll QScrollBar::sub-page:vertical {
          background: transparent;
        }
    """)

  # --------------------------------------------------
  # CONTROL STATES
  # --------------------------------------------------
  @property
  def blur_enabled(self):
    return self.blur_button.isChecked()

  @property
  def detection_enabled(self):
    return self.detection_button.isChecked()
