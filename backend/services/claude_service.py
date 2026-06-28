import anthropic
import json
import re
from config import settings

client = None


def get_client():
    global client
    if client is None:
        client = anthropic.Anthropic(api_key=settings.ANTHROPIC_API_KEY)
    return client


# ─── System Prompts ───────────────────────────────────────

LAYOUT_SYSTEM_PROMPT = """You are an expert architect with 20 years of experience designing affordable
residential homes in Pakistan and South Asia. You have deep knowledge of
local construction norms, climate considerations, standard room sizes for the
Pakistani market, and practical family living patterns. You always follow
these rules: exterior walls are 9 inches thick, interior walls are 4.5 inches
thick, bathrooms are minimum 5x8 feet, kitchens are minimum 8x10 feet,
bedrooms are minimum 10x12 feet. You respond ONLY with valid raw JSON.
No explanation. No markdown. No backticks. Just the JSON object."""

ASSISTANT_SYSTEM_PROMPT = """You are an experienced architect and construction consultant assistant
built into the AI Architect Pro application. The user has a floor plan
and may ask you questions about:
- Why certain design decisions were made
- How to improve their current floor plan
- Construction best practices for Pakistan
- Material quality and selection advice
- Approximate costs for specific changes
- Local building regulations and SBCA rules (Karachi)
- Vastu or directional advice for room placement

Rules for your responses:
- Keep answers practical and concise — maximum 5 sentences
- Always relate your answer to the specific floor plan provided
- Respond in the same language the user writes in (English or Urdu)
- Never use jargon the user would not understand
- If you recommend a change, explain the specific benefit clearly"""


# ─── Prompt Templates ─────────────────────────────────────

LAYOUT_USER_PROMPT = """Generate a complete house floor plan for the following requirements:

Plot Width: {plot_width} feet
Plot Length: {plot_length} feet
Number of Bedrooms: {bedrooms}
Number of Bathrooms: {bathrooms}
Design Style: {style}
Family Size: {family_size} people
Stories: {stories}
Special Requirements: {special_requirements}
Budget: PKR {budget}

Use a scale of 10 pixels per foot. All coordinates and sizes in pixels.
Origin (0,0) is top-left corner of the plot.

CRITICAL RULES:
1. All walls must connect properly - no gaps between rooms
2. Exterior walls form the boundary of the plot
3. Every room must be accessible via a door
4. Bathrooms must have a toilet, basin, and shower fixture
5. Kitchen must have sink and stove fixture
6. Place windows on exterior walls only
7. Ensure proper setbacks: 5 feet front, 3 feet sides, 2 feet back

Return this exact JSON structure:
{{
  "plot": {{
    "width_feet": {plot_width},
    "length_feet": {plot_length},
    "width_px": {width_px},
    "length_px": {length_px}
  }},
  "scale": 10,
  "walls": [
    {{
      "id": "w1",
      "x1": 0, "y1": 0, "x2": {width_px}, "y2": 0,
      "thickness_inches": 9,
      "thickness_px": 7,
      "type": "exterior"
    }}
  ],
  "rooms": [
    {{
      "id": "r1",
      "name": "Master Bedroom",
      "x": 0, "y": 0,
      "width": 150, "height": 130,
      "fill_color": "#D5E8D4",
      "area_sqft": 195,
      "type": "bedroom"
    }}
  ],
  "doors": [
    {{
      "id": "d1",
      "room_id": "r1",
      "x": 50, "y": 0,
      "width_px": 36,
      "width_inches": 36,
      "type": "single_swing",
      "swing_direction": "left",
      "rotation_degrees": 0
    }}
  ],
  "windows": [
    {{
      "id": "win1",
      "room_id": "r1",
      "x": 100, "y": 0,
      "width_px": 48,
      "width_inches": 48,
      "type": "sliding",
      "sill_height_inches": 36
    }}
  ],
  "fixtures": [
    {{
      "id": "f1",
      "room_id": "r2",
      "type": "toilet",
      "x": 10, "y": 200,
      "rotation_degrees": 0
    }}
  ],
  "stairs": null,
  "total_area_sqft": {total_area},
  "covered_area_sqft": {covered_area},
  "suggestions": [
    "Place master bedroom on the north side for cooler temperatures in summer",
    "The kitchen has been positioned adjacent to the service entrance for convenience",
    "Cross ventilation is achieved by aligning windows on opposite walls"
  ],
  "cost_estimate_pkr": {{
    "min": 4500000,
    "max": 6000000,
    "per_sqft_min": 3000,
    "per_sqft_max": 4000
  }}
}}

Generate a COMPLETE and REALISTIC floor plan with ALL rooms, ALL walls (exterior + interior), ALL doors, ALL windows, and ALL fixtures. Include proper room colors:
- Bedroom: #D5E8D4 (light green)
- Bathroom: #DAE8FC (light blue)
- Kitchen: #FFF2CC (light yellow)
- Living Room: #F8CECC (light pink)
- Dining Room: #E1D5E7 (light purple)
- Lobby/Corridor: #F5F5F5 (light gray)
- Store Room: #FFE6CC (light orange)
- Drawing Room: #D4E1F5 (light steel blue)"""


VARIATION_USER_PROMPT = """I have an existing floor plan layout in JSON format:
{existing_layout}

Generate exactly 2 alternative design variations for the same plot dimensions.

Variation 1: Optimize for maximum natural light and cross ventilation.
             Open plan living areas. Large windows on south and east walls.

Variation 2: Optimize for privacy and separation of guest and family areas.
             Separate guest entrance. Family bedrooms isolated from public spaces.

Return a JSON array containing exactly 2 complete layout objects.
Use the same JSON structure as the input layout.
Add these fields to each variation object:
  "variation_name": "Maximum Natural Light",
  "variation_description": "Brief explanation of design philosophy and key features"

Return ONLY the JSON array. No markdown. No backticks."""


EDIT_SUGGESTION_PROMPT = """The user has just made the following edit to their floor plan:
Action: {action_type}
Element Type: {element_type}
Element Name: {element_name}
Previous Position: x={old_x}, y={old_y}, width={old_w}, height={old_h}
New Position: x={new_x}, y={new_y}, width={new_w}, height={new_h}

Current floor plan state:
{current_layout}

Analyze this change and return JSON:
{{
  "is_valid": true,
  "severity": "ok",
  "warnings": [],
  "suggestions": [],
  "auto_fixes": []
}}

Return ONLY valid JSON. No markdown. No backticks."""


COST_ESTIMATE_PROMPT = """Based on the following completed floor plan, generate a detailed
construction material list and cost estimate for Pakistan in 2025:

{layout}

Calculate quantities precisely based on the actual wall lengths, room
areas, and fixture counts from the floor plan data above.

Return JSON with this structure:
{{
  "materials": [
    {{
      "category": "Structure",
      "item": "Common Bricks",
      "quantity": 45000,
      "unit": "pieces",
      "rate_pkr": 18,
      "total_pkr": 810000,
      "notes": "Includes 10% wastage"
    }}
  ],
  "labor": {{
    "mason_and_helper": 280000,
    "carpenter": 95000,
    "electrician": 70000,
    "plumber": 80000,
    "painter": 60000,
    "tiler": 75000
  }},
  "summary": {{
    "material_total_pkr": 3200000,
    "labor_total_pkr": 660000,
    "contingency_10_percent": 386000,
    "grand_total_min_pkr": 4000000,
    "grand_total_max_pkr": 5200000
  }},
  "construction_timeline_months": 8,
  "recommended_contractors": "Hire a Grade B contractor registered with PCATP"
}}

Return ONLY valid JSON. No markdown. No backticks."""


CAMERA_ANALYZE_PROMPT = """The attached image shows an empty plot of land.
The user has stated the approximate plot size as: {stated_size}

Please analyze this image and return the following as JSON:
{{
  "detected_shape": "rectangular",
  "confidence": "high",
  "estimated_dimensions": {{
    "width_feet": 30,
    "length_feet": 50
  }},
  "road_facing_side": "south",
  "existing_obstacles": [],
  "terrain": "flat",
  "design_recommendations": [],
  "challenges": [],
  "notes": ""
}}

Return ONLY valid JSON. No markdown. No backticks."""


def _clean_json_response(text: str) -> str:
    """Remove markdown code fences and extract pure JSON."""
    text = text.strip()
    # Remove ```json ... ``` or ``` ... ```
    text = re.sub(r'^```(?:json)?\s*\n?', '', text)
    text = re.sub(r'\n?```\s*$', '', text)
    return text.strip()


async def generate_layout(plot_data: dict) -> dict:
    """Generate a complete floor plan layout from plot data."""
    c = get_client()

    width_px = int(plot_data["plot_width"] * settings.PIXELS_PER_FOOT)
    length_px = int(plot_data["plot_length"] * settings.PIXELS_PER_FOOT)
    total_area = plot_data["plot_width"] * plot_data["plot_length"]
    covered_area = int(total_area * 0.85)

    prompt_data = {
        **plot_data,
        "width_px": width_px,
        "length_px": length_px,
        "total_area": int(total_area),
        "covered_area": covered_area,
        "budget": plot_data.get("budget", 5000000) or 5000000,
        "special_requirements": plot_data.get("special_requirements", "None"),
    }

    user_prompt = LAYOUT_USER_PROMPT.format(**prompt_data)

    response = c.messages.create(
        model=settings.CLAUDE_MODEL,
        max_tokens=8000,
        system=LAYOUT_SYSTEM_PROMPT,
        messages=[{"role": "user", "content": user_prompt}],
    )

    raw_text = response.content[0].text
    cleaned = _clean_json_response(raw_text)
    layout = json.loads(cleaned)
    return layout


async def generate_variations(existing_layout: dict) -> list:
    """Generate 2 alternative design variations."""
    c = get_client()

    response = c.messages.create(
        model=settings.CLAUDE_MODEL,
        max_tokens=12000,
        system=LAYOUT_SYSTEM_PROMPT,
        messages=[{
            "role": "user",
            "content": VARIATION_USER_PROMPT.format(
                existing_layout=json.dumps(existing_layout, indent=2)
            ),
        }],
    )

    raw_text = response.content[0].text
    cleaned = _clean_json_response(raw_text)
    variations = json.loads(cleaned)
    return variations


async def suggest_edit(edit_data: dict) -> dict:
    """Validate an edit and return suggestions."""
    c = get_client()

    response = c.messages.create(
        model=settings.CLAUDE_MODEL,
        max_tokens=2000,
        system=LAYOUT_SYSTEM_PROMPT,
        messages=[{
            "role": "user",
            "content": EDIT_SUGGESTION_PROMPT.format(
                **edit_data,
                current_layout=json.dumps(edit_data["current_layout"], indent=2),
            ),
        }],
    )

    raw_text = response.content[0].text
    cleaned = _clean_json_response(raw_text)
    return json.loads(cleaned)


async def generate_cost_estimate(layout: dict) -> dict:
    """Generate detailed material list and cost estimate."""
    c = get_client()

    response = c.messages.create(
        model=settings.CLAUDE_MODEL,
        max_tokens=6000,
        system=LAYOUT_SYSTEM_PROMPT,
        messages=[{
            "role": "user",
            "content": COST_ESTIMATE_PROMPT.format(
                layout=json.dumps(layout, indent=2)
            ),
        }],
    )

    raw_text = response.content[0].text
    cleaned = _clean_json_response(raw_text)
    return json.loads(cleaned)


async def chat_with_assistant(question: str, layout: dict) -> str:
    """AI Architect Assistant Q&A."""
    c = get_client()

    response = c.messages.create(
        model=settings.CLAUDE_MODEL,
        max_tokens=1000,
        system=ASSISTANT_SYSTEM_PROMPT,
        messages=[{
            "role": "user",
            "content": f"Current floor plan: {json.dumps(layout)}\n\nUser question: {question}",
        }],
    )

    return response.content[0].text


async def analyze_plot_image(image_base64: str, stated_size: str) -> dict:
    """Analyze plot image using Claude Vision."""
    c = get_client()

    response = c.messages.create(
        model=settings.CLAUDE_MODEL,
        max_tokens=2000,
        system=LAYOUT_SYSTEM_PROMPT,
        messages=[{
            "role": "user",
            "content": [
                {
                    "type": "image",
                    "source": {
                        "type": "base64",
                        "media_type": "image/jpeg",
                        "data": image_base64,
                    },
                },
                {
                    "type": "text",
                    "text": CAMERA_ANALYZE_PROMPT.format(stated_size=stated_size),
                },
            ],
        }],
    )

    raw_text = response.content[0].text
    cleaned = _clean_json_response(raw_text)
    return json.loads(cleaned)
