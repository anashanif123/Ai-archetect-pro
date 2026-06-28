from fastapi import APIRouter, HTTPException
from models.schemas import CostEstimateRequest
from services.gemini_service import generate_cost_estimate
import json

router = APIRouter()


@router.post("/cost-estimate")
async def api_cost_estimate(data: CostEstimateRequest):
    """Generate detailed material list and cost breakdown."""
    try:
        estimate = await generate_cost_estimate(data.layout)
        return {"success": True, "estimate": estimate}
    except json.JSONDecodeError:
        raise HTTPException(status_code=500, detail="AI returned invalid estimate data. Please try again.")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Cost estimation failed: {str(e)}")
