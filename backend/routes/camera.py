from fastapi import APIRouter, HTTPException
from models.schemas import CameraAnalyzeRequest
from services.gemini_service import analyze_plot_image

router = APIRouter()


@router.post("/analyze-plot")
async def api_analyze_plot(data: CameraAnalyzeRequest):
    """Analyze a plot image using Claude Vision."""
    try:
        result = await analyze_plot_image(data.image_base64, data.stated_size)
        return {"success": True, "analysis": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Plot analysis failed: {str(e)}")
