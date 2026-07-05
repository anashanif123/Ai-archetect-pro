from fastapi import APIRouter, HTTPException
from models.schemas import CostEstimateRequest
from services.material_estimator import estimate_materials

router = APIRouter()


@router.post("/cost-estimate")
async def api_cost_estimate(data: CostEstimateRequest):
    """Detailed material list + cost breakdown.

    Algorithmic quantity takeoff (no AI): instant, deterministic, and derived
    from the actual wall lengths / room areas in the layout.
    """
    try:
        estimate = estimate_materials(data.layout)
        return {"success": True, "estimate": estimate}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Cost estimation failed: {str(e)}")
