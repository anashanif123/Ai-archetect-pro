from fastapi import APIRouter, HTTPException
from fastapi.responses import Response
from models.schemas import ExportDXFRequest, ExportPDFRequest
from services.dxf_generator import export_to_dxf

router = APIRouter()


@router.post("/export-dxf")
async def api_export_dxf(data: ExportDXFRequest):
    """Export floor plan as AutoCAD DXF file."""
    try:
        dxf_bytes = export_to_dxf(data.layout, data.project_name)
        return Response(
            content=dxf_bytes,
            media_type="application/dxf",
            headers={
                "Content-Disposition": f'attachment; filename="{data.project_name}.dxf"'
            },
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"DXF export failed: {str(e)}")


@router.post("/export-pdf")
async def api_export_pdf(data: ExportPDFRequest):
    """Export floor plan as PDF (generates via server-side rendering).
    Note: Primary PDF export is client-side via jsPDF.
    This endpoint serves as a fallback / server-side option."""
    try:
        # For MVP, return layout data formatted for client-side PDF generation
        return {
            "success": True,
            "message": "Use client-side jsPDF for PDF generation. Layout data returned for reference.",
            "layout": data.layout,
            "title_block": {
                "project_name": data.project_name,
                "owner_name": data.owner_name,
                "plot_address": data.plot_address,
                "generated_by": "AI Architect Pro v2.0",
            },
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"PDF export failed: {str(e)}")
