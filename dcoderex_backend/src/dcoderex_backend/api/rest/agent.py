"""SSE endpoint for AG-UI agent streaming (secondary transport)."""

from ag_ui.core import RunAgentInput
from ag_ui.encoder import EventEncoder
from fastapi import APIRouter, Request
from fastapi.responses import StreamingResponse

from dcoderex_backend.application.agent_service import agent_service

router = APIRouter(prefix="/agent")


@router.post("/")
async def run_agent_sse(input_data: RunAgentInput, request: Request):
    """Stream AG-UI events via Server-Sent Events."""
    accept = request.headers.get("accept") or "text/event-stream"
    encoder = EventEncoder(accept=accept)

    # Ensure context is a list (ag_ui_langgraph iterates over it)
    if input_data.context is None:
        input_data.context = []

    async def event_generator():
        agent = agent_service.get_agent()
        async for event in agent.run(input_data):
            yield encoder.encode(event)

    return StreamingResponse(event_generator(), media_type=encoder.get_content_type())


# Also mount via add_langgraph_fastapi_endpoint for standard AG-UI compatibility
# This is registered in main.py