from fastapi import APIRouter, HTTPException
from models.schemas import VariationRequest
from services.layout_engine import generate_layout

router = APIRouter()


@router.post("/generate-variations")
async def api_generate_variations(data: VariationRequest):
    """Generate 2 alternative design variations for existing layout."""
    try:
        existing = data.existing_layout
        plot = existing.get("plot", {})
        rooms = existing.get("rooms", [])

        pw = plot.get("width_feet", 25)
        pl = plot.get("length_feet", 45)

        bedrooms = sum(1 for r in rooms if r.get("type") == "bedroom")
        bathrooms = sum(1 for r in rooms if r.get("type") == "bathroom")
        bedrooms = max(bedrooms, 2)
        bathrooms = max(bathrooms, 1)

        styles = ["Traditional", "Contemporary"]
        variations = []
        for style in styles:
            layout = generate_layout(
                plot_width=pw,
                plot_length=pl,
                bedrooms=bedrooms,
                bathrooms=bathrooms,
                style=style,
                family_size=5,
                stories=1,
            )
            layout["variation_name"] = f"{style} Layout"
            layout["variation_style"] = style
            variations.append(layout)

        return {"success": True, "variations": variations}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Variation generation failed: {str(e)}")
