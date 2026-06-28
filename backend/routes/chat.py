from fastapi import APIRouter, HTTPException
from models.schemas import ChatRequest
from services.gemini_service import chat_with_assistant

router = APIRouter()


@router.post("/chat")
async def api_chat(data: ChatRequest):
    """AI Architect Assistant — ask questions about your design."""
    try:
        answer = await chat_with_assistant(data.question, data.layout)
        return {"success": True, "answer": answer}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Chat failed: {str(e)}")
