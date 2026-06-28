from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
from services.gemini_service import generate_professional_report
import json

router = APIRouter()


class ArchitectReportRequest(BaseModel):
    plot_data: dict
    layout: dict


@router.post("/architect-report")
async def api_architect_report(data: ArchitectReportRequest):
    """Generate complete professional architect analysis report."""
    try:
        report = await generate_professional_report(data.plot_data, data.layout)
        return {"success": True, "report": report}
    except json.JSONDecodeError:
        raise HTTPException(status_code=500, detail="AI returned invalid report data. Please try again.")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Report generation failed: {str(e)}")
