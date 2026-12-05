"""REST endpoints for conversation lifecycle management."""

from fastapi import APIRouter, HTTPException

from dcoderex_backend.application.session_service import session_service
from dcoderex_backend.core.exceptions import SessionNotFound

router = APIRouter(prefix="/conversations")


@router.post("/")
async def create_conversation():
    """Create a new conversation session."""
    session = session_service.create()
    return {"session_id": session.session_id, "created_at": session.created_at}


@router.get("/")
async def list_conversations():
    """List all active conversation sessions."""
    sessions = session_service.list_sessions()
    return [
        {"session_id": s.session_id, "created_at": s.created_at, "message_count": len(s.messages)}
        for s in sessions
    ]


@router.get("/{session_id}")
async def get_conversation(session_id: str):
    """Get conversation metadata by session ID."""
    try:
        session = session_service.get(session_id)
    except SessionNotFound as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    return {
        "session_id": session.session_id,
        "created_at": session.created_at,
        "message_count": len(session.messages),
    }


@router.get("/{session_id}/messages")
async def get_messages(session_id: str):
    """Get paginated message history for a conversation."""
    try:
        session = session_service.get(session_id)
    except SessionNotFound as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    return {"session_id": session.session_id, "messages": session.get_messages()}


@router.delete("/{session_id}")
async def delete_conversation(session_id: str):
    """Delete a conversation session."""
    try:
        session_service.delete(session_id)
    except SessionNotFound as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    return {"status": "deleted"}