"""WebSocket endpoint for AG-UI agent streaming (primary transport)."""

import asyncio
import json

from ag_ui.core import RunAgentInput, TransportCapabilities
from ag_ui.encoder import EventEncoder
from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from dcoderex_backend.application.agent_service import agent_service

router = APIRouter()


@router.get("/capabilities")
async def get_capabilities():
    """Return AG-UI transport capabilities.

    Advertises WebSocket as the primary streaming transport. SSE is not
    supported; clients should connect via WebSocket at /ws.
    """
    return TransportCapabilities(
        websocket=True,
        streaming=False,
        http_binary=False,
        push_notifications=False,
        resumable=False,
    )


@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    """Bidirectional WebSocket endpoint for AG-UI agent streaming.

    Client sends RunAgentInput as first JSON message, then receives AG-UI
    events as bare JSON frames. Client can send CANCELLATION or TOOL_APPROVAL
    events on the same connection.
    """
    await websocket.accept()
    encoder = EventEncoder()

    # Receive RunAgentInput as the first message
    try:
        raw = await websocket.receive_text()
    except WebSocketDisconnect:
        return

    try:
        data = json.loads(raw)
        if data.get("context") is None:
            data["context"] = []
        input_data = RunAgentInput(**data)
    except (json.JSONDecodeError, ValueError, TypeError):
        await websocket.send_text(json.dumps({"type": "error", "message": "Invalid RunAgentInput"}))
        await websocket.close()
        return

    agent = agent_service.get_agent()
    task = None

    async def run_agent():
        async for event in agent.run(input_data):
            encoded = encoder.encode(event)
            # Strip SSE "data: " prefix and trailing "\n\n" for bare JSON frames
            encoded = encoded.removeprefix("data: ")
            encoded = encoded.removesuffix("\n\n")
            await websocket.send_text(encoded)

    task = asyncio.create_task(run_agent())

    try:
        while True:
            raw = await websocket.receive_text()
            try:
                msg = json.loads(raw)
            except json.JSONDecodeError:
                await websocket.send_text(
                    json.dumps({"type": "error", "message": "Invalid JSON"})
                )
                continue

            msg_type = msg.get("type")
            if msg_type == "CANCELLATION":
                if task and not task.done():
                    task.cancel()
            elif msg_type == "TOOL_APPROVAL":
                # HITL: resume via Command (handled by RunGuidanceMiddleware)
                await websocket.send_text(
                    json.dumps({"type": "ack", "message": "Tool approval received"})
                )
            else:
                await websocket.send_text(
                    json.dumps({"type": "error", "message": f"Unknown message type: {msg_type}"})
                )
    except WebSocketDisconnect:
        if task and not task.done():
            task.cancel()
    finally:
        if task and not task.done():
            task.cancel()