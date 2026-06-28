from fastapi import APIRouter, HTTPException
from models.schemas import EditSuggestionRequest
from services.gemini_service import suggest_edit

router = APIRouter()


@router.post("/suggest-edit")
async def api_suggest_edit(data: EditSuggestionRequest):
    """Validate user edit and return intelligent suggestions."""
    try:
        edit_data = {
            "action_type": data.action_type,
            "element_type": data.element_type,
            "element_name": data.element_name,
            "old_x": data.old_x,
            "old_y": data.old_y,
            "old_w": data.old_w,
            "old_h": data.old_h,
            "new_x": data.new_x,
            "new_y": data.new_y,
            "new_w": data.new_w,
            "new_h": data.new_h,
            "current_layout": data.current_layout,
        }
        result = await suggest_edit(edit_data)
        return {"success": True, "result": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Edit suggestion failed: {str(e)}")
