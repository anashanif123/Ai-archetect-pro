from fastapi import APIRouter, HTTPException
from models.schemas import VariationRequest
from services.layout_engine import generate_layout, mirror_layout

router = APIRouter()


@router.post("/generate-variations")
async def api_generate_variations(data: VariationRequest):
    """Generate 2 genuinely different design variations for the existing layout."""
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

        # Carry over stories / facing / region from the existing design if present
        stories = existing.get("total_stories", 2 if existing.get("floors") else 1)
        facing = (existing.get("orientation_analysis") or {}).get("facing", "North")
        region = (existing.get("cost_estimate") or {}).get("region", "Pakistan")

        base = generate_layout(
            plot_width=pw, plot_length=pl, bedrooms=bedrooms, bathrooms=bathrooms,
            style="Traditional", family_size=5, stories=stories,
            facing=facing, region=region,
        )
        base["variation_name"] = "Traditional Layout"
        base["variation_style"] = "Traditional"

        # Second variation = mirrored (entrance & service flipped to opposite side)
        mirrored = mirror_layout(base)
        mirrored["variation_name"] = "Contemporary (Mirrored) Layout"
        mirrored["variation_style"] = "Contemporary"

        return {"success": True, "variations": [base, mirrored]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Variation generation failed: {str(e)}")
