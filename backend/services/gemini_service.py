from openai import AsyncOpenAI
import json
import re
import base64
from config import settings

_client = None


def get_client():
    global _client
    if _client is None:
        _client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)
    return _client


# ─── System Prompts ───────────────────────────────────────

LAYOUT_SYSTEM_PROMPT = """You are a strict, professional residential architect specializing in Pakistan and South Asia.
You ONLY output valid raw JSON. No explanation. No markdown. No code fences. No extra text. JUST JSON.

ABSOLUTE RULES — NEVER VIOLATE:
- You MUST include EXACTLY the number of bedrooms the user specifies. Not one more, not one less.
- You MUST include EXACTLY the number of bathrooms the user specifies. Not one more, not one less.
- Exterior walls: 9 inches thick (thickness_px: 7)
- Interior walls: 4.5 inches thick (thickness_px: 4)
- Minimum bedroom: 10×12 feet → 100px × 120px
- Minimum bathroom: 5×8 feet → 50px × 80px
- Minimum kitchen: 8×10 feet → 80px × 100px
- Scale: 10 pixels = 1 foot ALWAYS
- Plot setbacks: Front=5ft (50px), Sides=3ft (30px), Back=2ft (20px)
- Usable interior starts at x=30, y=50 after setbacks
- Room x,y coordinates are TOP-LEFT corners
- All rooms must fit WITHIN plot boundaries
- Every room needs at least one door
- Bathrooms always get: toilet + basin + shower fixtures
- Kitchen always gets: kitchen_sink + stove fixtures"""

ASSISTANT_SYSTEM_PROMPT = """You are an experienced architect and construction consultant built into AI Architect Pro.
The user has a floor plan and may ask about design decisions, improvements, construction, materials, costs,
local building regulations (SBCA Karachi / NDMA / Building Code of Pakistan), or Vastu.

Rules:
- Maximum 5 practical sentences per answer
- Respond in the same language the user writes in (English or Urdu)
- Always relate answer to the actual floor plan data
- If recommending a change, explain the specific benefit clearly"""

PROFESSIONAL_ARCHITECT_SYSTEM = """You are a world-class architect and designer with 30+ years experience in South Asian residential projects.
You provide complete professional architectural reports covering ALL aspects of design.
Always respond in valid JSON only. No markdown. No code fences. Pure JSON."""

# ─── Layout Generation Prompt (STRICT) ───────────────────

LAYOUT_USER_PROMPT = """GENERATE A FLOOR PLAN. FOLLOW ALL REQUIREMENTS EXACTLY.

=== MANDATORY REQUIREMENTS (DO NOT IGNORE) ===
Plot Width: {plot_width} feet ({width_px} pixels)
Plot Length: {plot_length} feet ({length_px} pixels)
EXACT Bedrooms Required: {bedrooms} (YOU MUST CREATE EXACTLY {bedrooms} BEDROOMS)
EXACT Bathrooms Required: {bathrooms} (YOU MUST CREATE EXACTLY {bathrooms} BATHROOMS)
Design Style: {style}
Family Size: {family_size} people
Stories: {stories}
Special Requirements: {special_requirements}
Budget: PKR {budget}

=== PIXEL COORDINATE SYSTEM ===
- 10 pixels = 1 foot
- Plot starts at (0,0) top-left
- Interior usable area: x from 30 to {width_px_minus_30}, y from 50 to {length_px_minus_20}
- Usable width: {usable_width}px, Usable length: {usable_length}px

=== ROOM PLACEMENT STRATEGY ===
Divide usable area into zones:
- If {bedrooms} bedrooms: place them along back/sides
- Living room: front area near entrance
- Kitchen: back or side
- Each bathroom MUST be adjacent to at least one bedroom

=== MANDATORY ROOM COUNT VERIFICATION ===
Before returning JSON, count: rooms with type="bedroom" MUST equal {bedrooms}
Count: rooms with type="bathroom" MUST equal {bathrooms}
If count doesn't match, ADD more rooms until it does.

=== REQUIRED JSON STRUCTURE ===
Return ONLY this JSON. No other text.

{{
  "plot": {{
    "width_feet": {plot_width},
    "length_feet": {plot_length},
    "width_px": {width_px},
    "length_px": {length_px}
  }},
  "scale": 10,
  "walls": [
    {{"id": "w1", "x1": 0, "y1": 0, "x2": {width_px}, "y2": 0, "thickness_inches": 9, "thickness_px": 7, "type": "exterior"}},
    {{"id": "w2", "x1": {width_px}, "y1": 0, "x2": {width_px}, "y2": {length_px}, "thickness_inches": 9, "thickness_px": 7, "type": "exterior"}},
    {{"id": "w3", "x1": {width_px}, "y1": {length_px}, "x2": 0, "y2": {length_px}, "thickness_inches": 9, "thickness_px": 7, "type": "exterior"}},
    {{"id": "w4", "x1": 0, "y1": {length_px}, "x2": 0, "y2": 0, "thickness_inches": 9, "thickness_px": 7, "type": "exterior"}}
    /* ADD INTERIOR WALLS HERE */
  ],
  "rooms": [
    /* ADD ALL {bedrooms} BEDROOMS + {bathrooms} BATHROOMS + kitchen + living room + other rooms HERE */
    /* BEDROOM EXAMPLE: */
    {{"id": "r1", "name": "Master Bedroom", "x": 30, "y": 50, "width": 150, "height": 130, "fill_color": "#D5E8D4", "area_sqft": 195, "type": "bedroom"}},
    /* BATHROOM EXAMPLE: */
    {{"id": "r2", "name": "Bathroom 1", "x": 180, "y": 50, "width": 60, "height": 80, "fill_color": "#DAE8FC", "area_sqft": 48, "type": "bathroom"}}
  ],
  "doors": [
    {{"id": "d1", "room_id": "r1", "x": 50, "y": 50, "width_px": 36, "width_inches": 36, "type": "single_swing", "swing_direction": "left", "rotation_degrees": 0}}
  ],
  "windows": [
    {{"id": "win1", "room_id": "r1", "x": 100, "y": 0, "width_px": 50, "width_inches": 50, "type": "sliding", "sill_height_inches": 36}}
  ],
  "fixtures": [
    {{"id": "f1", "room_id": "r2", "type": "toilet", "x": 185, "y": 55, "rotation_degrees": 0}},
    {{"id": "f2", "room_id": "r2", "type": "basin", "x": 210, "y": 55, "rotation_degrees": 0}},
    {{"id": "f3", "room_id": "r2", "type": "shower", "x": 185, "y": 100, "rotation_degrees": 0}}
  ],
  "stairs": null,
  "total_area_sqft": {total_area},
  "covered_area_sqft": {covered_area},
  "suggestions": [
    "Master bedroom placed on north side for cooler temperatures in summer",
    "Kitchen positioned near service entrance for convenience",
    "Cross ventilation achieved by window alignment"
  ],
  "architect_notes": {{
    "design_concept": "Brief design concept description",
    "ventilation_strategy": "How ventilation is achieved",
    "privacy_zoning": "Public vs private area separation approach",
    "structural_notes": "Key structural considerations"
  }},
  "cost_estimate_pkr": {{
    "min": {cost_min},
    "max": {cost_max},
    "per_sqft_min": 3000,
    "per_sqft_max": 4500
  }}
}}

=== FINAL CHECKLIST BEFORE RETURNING ===
✓ Exactly {bedrooms} rooms with type="bedroom"
✓ Exactly {bathrooms} rooms with type="bathroom"
✓ All rooms fit within x:0-{width_px}, y:0-{length_px}
✓ Kitchen included
✓ Living room included
✓ Every room has a door
✓ Output is pure JSON only

Room colors:
bedroom="#D5E8D4", bathroom="#DAE8FC", kitchen="#FFF2CC",
living="#F8CECC", dining="#E1D5E7", lobby="#F5F5F5",
store="#FFE6CC", drawing="#D4E1F5"
"""

VARIATION_USER_PROMPT = """Generate 2 alternative floor plan variations for the same plot.

Original Layout:
{existing_layout}

Variation 1 — Maximum Natural Light: Open plan, large windows south/east walls, bright living areas
Variation 2 — Privacy Focused: Guest/family area separation, separate entrance, isolated bedrooms

STRICT RULES:
- Keep EXACT same number of bedrooms and bathrooms as original
- Keep EXACT same plot dimensions
- Add "variation_name" and "variation_description" fields to each layout object
- Return a JSON ARRAY of 2 complete layout objects
- Pure JSON array only, no markdown"""

EDIT_SUGGESTION_PROMPT = """Analyze this floor plan edit and return validation JSON.

Edit: {action_type} on {element_type} ({element_name})
Before: x={old_x}, y={old_y}, w={old_w}, h={old_h}
After: x={new_x}, y={new_y}, w={new_w}, h={new_h}

Layout: {current_layout}

Return JSON:
{{"is_valid": true, "severity": "ok", "warnings": [], "suggestions": [], "auto_fixes": []}}
Pure JSON only."""

COST_ESTIMATE_PROMPT = """Generate detailed Pakistan 2025 construction cost estimate.

Floor Plan:
{layout}

Return JSON:
{{
  "materials": [{{"category": "Structure", "item": "Common Bricks", "quantity": 45000, "unit": "pieces", "rate_pkr": 18, "total_pkr": 810000, "notes": "10% wastage included"}}],
  "labor": {{"mason_and_helper": 280000, "carpenter": 95000, "electrician": 70000, "plumber": 80000, "painter": 60000, "tiler": 75000}},
  "summary": {{"material_total_pkr": 3200000, "labor_total_pkr": 660000, "contingency_10_percent": 386000, "grand_total_min_pkr": 4000000, "grand_total_max_pkr": 5200000}},
  "construction_timeline_months": 8,
  "recommended_contractors": "Hire Grade B contractor registered with PCATP"
}}
Pure JSON only."""

PROFESSIONAL_ARCHITECT_PROMPT = """Generate a COMPLETE professional architectural analysis report for this floor plan.

Project Details:
Plot: {plot_width}' × {plot_length}' ({total_area} sq ft)
Bedrooms: {bedrooms} | Bathrooms: {bathrooms}
Style: {style} | Budget: PKR {budget}
Special Requirements: {special_requirements}
Current Floor Plan: {layout}

Return this COMPLETE JSON report:
{{
  "project_summary": {{
    "title": "Residential House Design",
    "concept": "Design concept in 2-3 sentences",
    "style_description": "Detailed style description",
    "key_features": ["feature1", "feature2", "feature3", "feature4", "feature5"]
  }},
  "space_analysis": {{
    "total_area_sqft": 0,
    "covered_area_sqft": 0,
    "efficiency_ratio": "85%",
    "room_breakdown": [
      {{"room": "Master Bedroom", "area_sqft": 195, "percentage": "15%", "adequacy": "Excellent"}}
    ],
    "circulation_analysis": "How movement flows through the house",
    "natural_light_rating": "Good/Excellent/Needs Improvement",
    "ventilation_rating": "Good/Excellent/Needs Improvement"
  }},
  "exterior_design": {{
    "front_elevation": {{
      "description": "Detailed front facade description",
      "key_elements": ["element1", "element2"],
      "materials": ["brick", "plaster"],
      "windows": "Window placement and style description",
      "entrance": "Main entrance design description"
    }},
    "roof_design": {{
      "type": "Flat RCC Slab with Parapet",
      "description": "Roof design details",
      "drainage": "Rainwater drainage plan"
    }},
    "facade_colors": {{
      "primary": "#F5F0E8",
      "secondary": "#C4A882",
      "accent": "#2C3E50",
      "trim": "#FFFFFF"
    }}
  }},
  "interior_design": {{
    "master_bedroom": {{
      "concept": "Interior concept for master bedroom",
      "color_palette": ["#F5F0E8", "#8B7355", "#2C3E50"],
      "furniture": ["King bed", "2x bedside tables", "Wardrobe", "Dressing table"],
      "flooring": "Vitrified tiles 60x60 or wooden flooring",
      "lighting": "Recessed LED ceiling + bedside lamps",
      "special_features": ["Attached bathroom", "Walk-in closet space"]
    }},
    "living_room": {{
      "concept": "Interior concept",
      "color_palette": ["#FFFFFF", "#F5F0E8", "#1A237E"],
      "furniture": ["3-seater sofa", "2-seater sofa", "Center table", "TV unit"],
      "flooring": "Marble or premium vitrified tiles",
      "lighting": "Central chandelier + recessed lights",
      "special_features": ["Feature wall", "Open to dining"]
    }},
    "kitchen": {{
      "concept": "Kitchen design concept",
      "layout_type": "L-shaped or Straight kitchen",
      "cabinets": "Modular kitchen with overhead cabinets",
      "countertop": "Granite countertop in dark grey",
      "appliances": ["Built-in stove", "Chimney/exhaust fan", "Refrigerator space"],
      "flooring": "Anti-skid ceramic tiles"
    }},
    "bathrooms": {{
      "concept": "Bathroom design concept",
      "tiles": "60x120cm full body porcelain tiles",
      "fixtures": "Grohe or TOTO fittings",
      "lighting": "Waterproof LED strips + ceiling light",
      "accessories": ["Mirror cabinet", "Towel rail", "Soap dispenser"]
    }}
  }},
  "materials_and_finishes": {{
    "structure": {{
      "foundation": "Isolated footing or strip foundation as per soil test",
      "columns": "9\" × 9\" RCC columns @ 10ft spacing",
      "beams": "9\" × 12\" RCC beams",
      "slab": "5\" RCC flat slab",
      "walls_exterior": "9\" brick masonry + 1\" plaster",
      "walls_interior": "4.5\" brick masonry + 0.75\" plaster"
    }},
    "finishes": {{
      "exterior_paint": "Weathershield or Sandtex weatherproof paint",
      "interior_paint": "Dulux Vinyl Matt or ICI Dulux",
      "flooring_main": "60x60cm vitrified tiles (Grade AA)",
      "flooring_wet": "Anti-skid ceramic tiles 30x30cm",
      "doors": "Solid wood or engineered wood flush doors",
      "windows": "UPVC or aluminum powder-coated frames"
    }},
    "quality_grades": {{
      "economy": "Pakistan-made materials, local contractors",
      "standard": "Mix of imported/local, reputed local brands",
      "premium": "Imported fixtures, branded materials, certified contractors"
    }}
  }},
  "electrical_layout": {{
    "main_panel": "100A MCB panel with RCCB protection",
    "circuits": ["Lighting circuit per floor", "Power sockets circuit", "AC dedicated circuit", "Kitchen circuit", "Water pump circuit"],
    "sockets_per_room": {{"bedroom": 4, "living": 6, "kitchen": 4, "bathroom": 2}},
    "lighting_plan": "LED throughout - 9W downlights bedrooms, 12W living areas",
    "safety": ["RCCB protection", "Earthing for all sockets", "Surge protector on main panel"],
    "estimated_load_kw": 12
  }},
  "plumbing_layout": {{
    "water_supply": "CPVC pipes for hot/cold water",
    "drainage": "4\" PVC drainage with proper slope",
    "water_storage": "500-gallon underground tank + 200-gallon overhead tank",
    "sewage": "Septic tank with soak pit OR main sewerage connection",
    "fixtures_grade": "Roca or TOTO for premium, local brands for economy",
    "key_points": ["Wet areas aligned vertically for efficient plumbing", "Inspection chambers at bends", "Water meter at main entrance"]
  }},
  "structural_recommendations": {{
    "soil_test": "MANDATORY before construction - bearing capacity test",
    "foundation_type": "Isolated/combined footings based on soil test",
    "column_spacing": "10-12 feet maximum for residential use",
    "earthquake_zone": "Pakistan is in Zone 2-4, use IS 1893 guidelines",
    "wind_load": "Design for 120 km/h wind speed minimum",
    "key_notes": ["Use M20 grade concrete for structural elements", "Fe-500 grade steel reinforcement", "Curing for minimum 28 days"]
  }},
  "sustainability": {{
    "solar_potential": "South-facing roof suitable for 3-5kW solar system",
    "rainwater_harvesting": "Underground storage with roof collection system",
    "natural_ventilation": "Cross ventilation through window alignment",
    "insulation": "AAC blocks for thermal insulation on exterior walls",
    "energy_saving": ["LED lighting throughout", "Energy Star rated AC", "Double-glazed windows", "Ceiling fans reduce AC load"],
    "estimated_monthly_bill_pkr": 8000
  }},
  "landscaping": {{
    "front_garden": "Small lawn with boundary wall design",
    "planting_suggestions": ["Neem tree for shade (back/side)", "Bougainvillea for boundary", "Jasmine for fragrance", "Small kitchen herb garden"],
    "boundary_wall": "9\" brick wall 7-8 feet high with decorative coping",
    "driveway": "Pavement tiles or concrete with parking for 1-2 cars",
    "outdoor_lighting": "Solar pathway lights, security floodlight at entrance"
  }},
  "design_variations_suggested": [
    {{
      "name": "Modern Minimalist",
      "description": "Clean white facade, large windows, flat roof, minimal ornamentation",
      "key_change": "Replace traditional elements with contemporary lines",
      "estimated_cost_change": "+5%"
    }},
    {{
      "name": "Traditional Pakistani",
      "description": "Arched doorways, jali screens, warm sandstone colors, decorative cornices",
      "key_change": "Add traditional architectural elements",
      "estimated_cost_change": "+8%"
    }},
    {{
      "name": "Contemporary Luxury",
      "description": "Double height entrance, feature walls, premium materials, smart home integration",
      "key_change": "Upgrade materials and add luxury features",
      "estimated_cost_change": "+35%"
    }}
  ],
  "render_prompts": {{
    "exterior_day": "Photorealistic exterior render of {style} style house, Pakistan residential, {plot_width}x{plot_length} feet plot, modern facade, daylight render, professional architectural visualization, 4K quality, blue sky, lush green garden",
    "exterior_evening": "Evening/dusk exterior render of {style} house Pakistan, warm lighting, facade illuminated, professional real estate photography style, cinematic",
    "living_room": "Photorealistic interior render living room Pakistan house, {style} style, natural light, modern furniture, high ceiling, architectural visualization 4K",
    "master_bedroom": "Luxury master bedroom interior Pakistan, {style} design, king bed, built-in wardrobe, soft lighting, high quality render"
  }},
  "construction_timeline": {{
    "phase_1_foundation": "4-6 weeks - excavation, foundation, DPC",
    "phase_2_structure": "8-12 weeks - columns, beams, slabs",
    "phase_3_masonry": "6-8 weeks - brick walls, internal partitions",
    "phase_4_services": "4-6 weeks - electrical, plumbing, HVAC rough-in",
    "phase_5_finishes": "8-10 weeks - plastering, tiles, painting, fixtures",
    "phase_6_handover": "2-4 weeks - final touches, cleaning, inspection",
    "total_estimated_months": 9
  }},
  "contractor_advice": {{
    "pakistan_specific": [
      "Register contractor with PCATP (Pakistan Council of Architects and Town Planners)",
      "Get approval from local Municipal Committee / Development Authority",
      "Hire separate supervisor (Naib Qasid) for daily site monitoring",
      "Purchase materials from registered suppliers to avoid substandard products"
    ],
    "cost_saving_tips": [
      "Buy bricks directly from kiln - save 15-20% vs retail",
      "Use local marble from Balochistan for floors - 40% cheaper than imported",
      "Install split AC instead of central - more economical for Pakistani weather",
      "Use PVC window frames instead of aluminum - cheaper and better insulation"
    ]
  }}
}}

Pure JSON only. No markdown. No explanation."""

CAMERA_ANALYZE_PROMPT = """Analyze this plot image.
User stated plot size: {stated_size}

Return JSON:
{{"detected_shape": "rectangular", "confidence": "high", "estimated_dimensions": {{"width_feet": 30, "length_feet": 50}}, "road_facing_side": "south", "existing_obstacles": [], "terrain": "flat", "design_recommendations": [], "challenges": [], "notes": ""}}
Pure JSON only."""


# ─── Helpers ──────────────────────────────────────────────

def _clean_json_response(text: str) -> str:
    text = text.strip()
    # Remove markdown code fences
    text = re.sub(r'^```(?:json)?\s*\n?', '', text, flags=re.MULTILINE)
    text = re.sub(r'\n?```\s*$', '', text, flags=re.MULTILINE)
    # Remove any leading/trailing non-JSON text
    # Find first { or [
    first_brace = min(
        (text.find('{') if text.find('{') != -1 else len(text)),
        (text.find('[') if text.find('[') != -1 else len(text))
    )
    if first_brace > 0:
        text = text[first_brace:]
    return text.strip()


async def _chat(system: str, user: str, temperature: float = 0.3, max_tokens: int = 8192) -> str:
    client = get_client()
    response = await client.chat.completions.create(
        model=settings.OPENAI_MODEL,
        messages=[
            {"role": "system", "content": system},
            {"role": "user", "content": user},
        ],
        temperature=temperature,
        max_tokens=max_tokens,
        response_format={"type": "json_object"} if max_tokens <= 8192 else None,
    )
    return response.choices[0].message.content


async def _chat_large(system: str, user: str, temperature: float = 0.3, max_tokens: int = 16000) -> str:
    """For large outputs that need more tokens."""
    client = get_client()
    response = await client.chat.completions.create(
        model=settings.OPENAI_MODEL,
        messages=[
            {"role": "system", "content": system},
            {"role": "user", "content": user},
        ],
        temperature=temperature,
        max_tokens=max_tokens,
    )
    return response.choices[0].message.content


async def _vision_chat(system: str, text: str, image_base64: str, temperature: float = 0.5, max_tokens: int = 2000) -> str:
    client = get_client()
    response = await client.chat.completions.create(
        model=settings.OPENAI_MODEL,
        messages=[
            {"role": "system", "content": system},
            {
                "role": "user",
                "content": [
                    {"type": "text", "text": text},
                    {"type": "image_url", "image_url": {"url": f"data:image/jpeg;base64,{image_base64}"}},
                ],
            },
        ],
        temperature=temperature,
        max_tokens=max_tokens,
    )
    return response.choices[0].message.content


# ─── Post-processing: Validate & fix room counts ──────────

def _validate_and_fix_layout(layout: dict, required_bedrooms: int, required_bathrooms: int) -> dict:
    """Ensure the layout has exactly the required number of rooms."""
    rooms = layout.get("rooms", [])

    bedroom_count = sum(1 for r in rooms if r.get("type") == "bedroom")
    bathroom_count = sum(1 for r in rooms if r.get("type") == "bathroom")

    plot = layout.get("plot", {})
    plot_w = plot.get("width_px", 300)
    plot_h = plot.get("length_px", 500)

    # Add missing bedrooms
    if bedroom_count < required_bedrooms:
        for i in range(bedroom_count, required_bedrooms):
            rooms.append({
                "id": f"r-extra-bed-{i}",
                "name": f"Bedroom {i + 1}",
                "x": 30,
                "y": 50 + i * 130,
                "width": 120,
                "height": 120,
                "fill_color": "#D5E8D4",
                "area_sqft": 144,
                "type": "bedroom"
            })

    # Add missing bathrooms
    if bathroom_count < required_bathrooms:
        for i in range(bathroom_count, required_bathrooms):
            rooms.append({
                "id": f"r-extra-bath-{i}",
                "name": f"Bathroom {i + 1}",
                "x": plot_w - 90,
                "y": 50 + i * 90,
                "width": 60,
                "height": 80,
                "fill_color": "#DAE8FC",
                "area_sqft": 48,
                "type": "bathroom"
            })

    layout["rooms"] = rooms
    return layout


# ─── Public API ───────────────────────────────────────────

async def generate_layout(plot_data: dict) -> dict:
    width_px = int(plot_data["plot_width"] * 10)
    length_px = int(plot_data["plot_length"] * 10)
    total_area = int(plot_data["plot_width"] * plot_data["plot_length"])
    covered_area = int(total_area * 0.85)
    budget = plot_data.get("budget", 5000000) or 5000000
    bedrooms = int(plot_data.get("bedrooms", 2))
    bathrooms = int(plot_data.get("bathrooms", 1))

    # Cost estimate based on area
    cost_per_sqft_min = 3000
    cost_per_sqft_max = 5000
    cost_min = covered_area * cost_per_sqft_min
    cost_max = covered_area * cost_per_sqft_max

    prompt = LAYOUT_USER_PROMPT.format(
        plot_width=plot_data["plot_width"],
        plot_length=plot_data["plot_length"],
        width_px=width_px,
        length_px=length_px,
        width_px_minus_30=width_px - 30,
        length_px_minus_20=length_px - 20,
        usable_width=width_px - 60,
        usable_length=length_px - 70,
        bedrooms=bedrooms,
        bathrooms=bathrooms,
        style=plot_data.get("style", "Modern"),
        family_size=plot_data.get("family_size", 5),
        stories=plot_data.get("stories", 1),
        special_requirements=plot_data.get("special_requirements", "None"),
        budget=int(budget),
        total_area=total_area,
        covered_area=covered_area,
        cost_min=cost_min,
        cost_max=cost_max,
    )

    raw = await _chat(
        system=LAYOUT_SYSTEM_PROMPT,
        user=prompt,
        temperature=0.2,  # Low temperature = more deterministic, follows instructions
        max_tokens=8000,
    )
    layout = json.loads(_clean_json_response(raw))

    # Safety net: ensure required room counts
    layout = _validate_and_fix_layout(layout, bedrooms, bathrooms)
    return layout


async def generate_variations(existing_layout: dict) -> list:
    raw = await _chat_large(
        system=LAYOUT_SYSTEM_PROMPT,
        user=VARIATION_USER_PROMPT.format(existing_layout=json.dumps(existing_layout, indent=2)),
        temperature=0.4,
        max_tokens=12000,
    )
    cleaned = _clean_json_response(raw)
    result = json.loads(cleaned)
    return result if isinstance(result, list) else result.get("variations", [result])


async def suggest_edit(edit_data: dict) -> dict:
    raw = await _chat(
        system=LAYOUT_SYSTEM_PROMPT,
        user=EDIT_SUGGESTION_PROMPT.format(
            **edit_data,
            current_layout=json.dumps(edit_data.get("current_layout", {}), indent=2),
        ),
        temperature=0.3,
        max_tokens=1000,
    )
    return json.loads(_clean_json_response(raw))


async def generate_cost_estimate(layout: dict) -> dict:
    raw = await _chat(
        system=LAYOUT_SYSTEM_PROMPT,
        user=COST_ESTIMATE_PROMPT.format(layout=json.dumps(layout, indent=2)),
        temperature=0.3,
        max_tokens=6000,
    )
    return json.loads(_clean_json_response(raw))


async def chat_with_assistant(question: str, layout: dict) -> str:
    client = get_client()
    response = await client.chat.completions.create(
        model=settings.OPENAI_MODEL,
        messages=[
            {"role": "system", "content": ASSISTANT_SYSTEM_PROMPT},
            {"role": "user", "content": f"Floor plan data: {json.dumps(layout)}\n\nQuestion: {question}"},
        ],
        temperature=0.7,
        max_tokens=800,
    )
    return response.choices[0].message.content


async def generate_professional_report(plot_data: dict, layout: dict) -> dict:
    """Generate complete professional architect report."""
    total_area = int(plot_data.get("plot_width", 30) * plot_data.get("plot_length", 50))

    prompt = PROFESSIONAL_ARCHITECT_PROMPT.format(
        plot_width=plot_data.get("plot_width", 30),
        plot_length=plot_data.get("plot_length", 50),
        total_area=total_area,
        bedrooms=plot_data.get("bedrooms", 3),
        bathrooms=plot_data.get("bathrooms", 2),
        style=plot_data.get("style", "Modern"),
        budget=int(plot_data.get("budget", 5000000)),
        special_requirements=plot_data.get("special_requirements", "None"),
        layout=json.dumps(layout, indent=2)[:3000],  # Truncate layout to save tokens
    )

    raw = await _chat_large(
        system=PROFESSIONAL_ARCHITECT_SYSTEM,
        user=prompt,
        temperature=0.4,
        max_tokens=6000,
    )
    return json.loads(_clean_json_response(raw))


async def analyze_plot_image(image_base64: str, stated_size: str) -> dict:
    raw = await _vision_chat(
        system=LAYOUT_SYSTEM_PROMPT,
        text=CAMERA_ANALYZE_PROMPT.format(stated_size=stated_size),
        image_base64=image_base64,
        temperature=0.3,
        max_tokens=1000,
    )
    return json.loads(_clean_json_response(raw))
