"""FastAPI application factory and entry point."""

from contextlib import asynccontextmanager

from ag_ui_langgraph import add_langgraph_fastapi_endpoint  # type: ignore[import-untyped]
from fastapi import FastAPI

from dcoderex_backend.api.router import api_router
from dcoderex_backend.api.websocket.router import router as websocket_router
from dcoderex_backend.application.agent_service import agent_service
from dcoderex_backend.core.config import settings
from dcoderex_backend.core.logging import setup_logging


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan: initialize logging and agent on startup."""
    setup_logging(settings.log_level)
    # Pre-compile the agent graph
    agent_service.get_graph()
    yield


def create_app() -> FastAPI:
    """Create and configure the FastAPI application."""
    app = FastAPI(
        title="dcoderex_backend",
        version="0.1.0",
        lifespan=lifespan,
    )

    # Mount AG-UI SSE endpoint via official adapter
    agent = agent_service.get_agent()
    add_langgraph_fastapi_endpoint(app, agent, path="/agent")

    # Include REST + WebSocket routers
    app.include_router(api_router)
    app.include_router(websocket_router)

    return app


def main():
    """Run the application with uvicorn."""
    import uvicorn

    app = create_app()
    uvicorn.run(app, host=settings.host, port=settings.port)


if __name__ == "__main__":
    main()