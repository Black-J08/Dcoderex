"""Combine all API routers."""

from fastapi import APIRouter

from dcoderex_backend.api.rest.agent import router as agent_router
from dcoderex_backend.api.rest.conversations import router as conversations_router
from dcoderex_backend.api.rest.health import router as health_router

api_router = APIRouter(prefix="/api/v1")

api_router.include_router(health_router)
api_router.include_router(conversations_router)
api_router.include_router(agent_router)