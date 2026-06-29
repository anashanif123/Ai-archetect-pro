from pydantic import BaseModel, Field
from typing import Optional
from enum import Enum


# ─── Enums ────────────────────────────────────────────────
class DesignStyle(str, Enum):
    modern = "Modern"
    traditional = "Traditional"
    minimalist = "Minimalist"
    contemporary = "Contemporary"


class WallType(str, Enum):
    exterior = "exterior"
    interior = "interior"


class DoorType(str, Enum):
    single_swing = "single_swing"
    double_swing = "double_swing"
    sliding = "sliding"
    bi_fold = "bi_fold"
    pocket = "pocket"


class WindowType(str, Enum):
    sliding = "sliding"
    casement = "casement"
    fixed = "fixed"
    bay = "bay"


class FixtureType(str, Enum):
    toilet = "toilet"
    basin = "basin"
    bathtub = "bathtub"
    shower = "shower"
    kitchen_sink = "kitchen_sink"
    stove = "stove"
    refrigerator = "refrigerator"
    dishwasher = "dishwasher"


# ─── Request Models ───────────────────────────────────────
class PlotInput(BaseModel):
    plot_width: float = Field(..., gt=0, description="Plot width in feet")
    plot_length: float = Field(..., gt=0, description="Plot length in feet")
    bedrooms: int = Field(default=2, ge=1, le=10)
    bathrooms: int = Field(default=1, ge=1, le=8)
    style: DesignStyle = DesignStyle.modern
    family_size: int = Field(default=5, ge=1, le=20)
    stories: int = Field(default=1, ge=1, le=3)
    special_requirements: str = ""
    budget: Optional[float] = None
    facing: str = "North"          # direction the plot front/road faces
    region: str = "Pakistan"       # for region-based construction cost


class VariationRequest(BaseModel):
    existing_layout: dict


class EditSuggestionRequest(BaseModel):
    action_type: str  # moved / resized / deleted / added
    element_type: str  # wall / door / window / fixture / room
    element_name: str
    old_x: float = 0
    old_y: float = 0
    old_w: float = 0
    old_h: float = 0
    new_x: float = 0
    new_y: float = 0
    new_w: float = 0
    new_h: float = 0
    current_layout: dict


class CostEstimateRequest(BaseModel):
    layout: dict


class ChatRequest(BaseModel):
    question: str
    layout: dict


class ExportDXFRequest(BaseModel):
    layout: dict
    project_name: str = "AI Architect Pro Design"


class ExportPDFRequest(BaseModel):
    layout: dict
    project_name: str = "AI Architect Pro Design"
    owner_name: str = ""
    plot_address: str = ""


class CameraAnalyzeRequest(BaseModel):
    image_base64: str
    stated_size: str = ""


# ─── Project Models ───────────────────────────────────────
class ProjectCreate(BaseModel):
    project_name: str
    layout: dict


class ProjectUpdate(BaseModel):
    project_name: Optional[str] = None
    layout: Optional[dict] = None


# ─── Auth Models ──────────────────────────────────────────
class UserRegister(BaseModel):
    email: str
    password: str
    full_name: str = ""


class UserLogin(BaseModel):
    email: str
    password: str


# ─── Response Models ──────────────────────────────────────
class Wall(BaseModel):
    id: str
    x1: float
    y1: float
    x2: float
    y2: float
    thickness_inches: float = 9
    thickness_px: float = 7
    type: WallType = WallType.exterior


class Room(BaseModel):
    id: str
    name: str
    x: float
    y: float
    width: float
    height: float
    fill_color: str = "#D5E8D4"
    area_sqft: float = 0
    type: str = "bedroom"


class Door(BaseModel):
    id: str
    room_id: str
    x: float
    y: float
    width_px: float = 36
    width_inches: float = 36
    type: DoorType = DoorType.single_swing
    swing_direction: str = "left"
    rotation_degrees: float = 0


class Window(BaseModel):
    id: str
    room_id: str
    x: float
    y: float
    width_px: float = 48
    width_inches: float = 48
    type: WindowType = WindowType.sliding
    sill_height_inches: float = 36


class Fixture(BaseModel):
    id: str
    room_id: str
    type: FixtureType
    x: float
    y: float
    rotation_degrees: float = 0


class CostEstimatePKR(BaseModel):
    min: float
    max: float
    per_sqft_min: float
    per_sqft_max: float


class LayoutResponse(BaseModel):
    plot: dict
    scale: int = 10
    walls: list = []
    rooms: list = []
    doors: list = []
    windows: list = []
    fixtures: list = []
    stairs: Optional[dict] = None
    total_area_sqft: float = 0
    covered_area_sqft: float = 0
    suggestions: list = []
    cost_estimate_pkr: Optional[dict] = None
