from fastapi import APIRouter, HTTPException
from models.schemas import PlotInput
from services.layout_engine import generate_layout

router = APIRouter()


@router.post("/generate-layout")
async def api_generate_layout(data: PlotInput):
    """Generate a complete floor plan layout using the algorithmic layout engine."""
    try:
        layout = generate_layout(
            plot_width=data.plot_width,
            plot_length=data.plot_length,
            bedrooms=data.bedrooms,
            bathrooms=data.bathrooms,
            style=data.style.value,
            family_size=data.family_size,
            stories=data.stories,
            special_requirements=data.special_requirements or "",
            budget=data.budget or 5000000,
            facing=data.facing or "North",
            region=data.region or "Pakistan",
        )
        return {"success": True, "layout": layout}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Layout generation failed: {str(e)}")
