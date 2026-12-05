"""Agent factory: builds and compiles the Deep Agent graph."""

from deepagents import create_deep_agent
from langgraph.checkpoint.memory import InMemorySaver

from dcoderex_backend.agent.system_prompt import RESEARCH_INSTRUCTIONS
from dcoderex_backend.agent.tools import internet_search


def create_agent():
    """Create and compile the Deep Agent graph with HITL middleware and in-memory checkpointer."""
    return create_deep_agent(
        model="openrouter:nvidia/nemotron-3.5-lightning:free",
        tools=[internet_search],
        system_prompt=RESEARCH_INSTRUCTIONS,
        checkpointer=InMemorySaver(),
    )