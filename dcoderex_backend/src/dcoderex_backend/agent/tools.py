"""Agent tools for internet search."""

from typing import Literal

from tavily import TavilyClient  # type: ignore[import-untyped]

from dcoderex_backend.core.config import settings

tavily_client = TavilyClient(api_key=settings.tavily_api_key)


def internet_search(
    query: str,
    max_results: int = 5,
    topic: Literal["general", "news", "finance"] = "general",
    include_raw_content: bool = False,
):
    """Run a web search using Tavily."""
    return tavily_client.search(
        query,
        max_results=max_results,
        include_raw_content=include_raw_content,
        topic=topic,
    )