"""Application service wrapping the Deep Agent graph and LangGraphAgent adapter."""

from ag_ui_langgraph import LangGraphAgent, RunGuidanceAgentMixin  # type: ignore[import-untyped]

from dcoderex_backend.agent.factory import create_agent


class GuidanceAgent(RunGuidanceAgentMixin, LangGraphAgent):
    """LangGraphAgent with HITL (RunGuidance) support for tool approval flows."""


class AgentService:
    """Provides access to the compiled agent graph and AG-UI adapter."""

    def __init__(self):
        self._graph = None
        self._agent = None

    def get_graph(self):
        """Return the compiled Deep Agent graph (with checkpointer)."""
        if self._graph is None:
            self._graph = create_agent()
        return self._graph

    def get_agent(self) -> GuidanceAgent:
        """Return a LangGraphAgent wrapping the compiled graph with HITL support."""
        if self._agent is None:
            graph = self.get_graph()
            self._agent = GuidanceAgent(name="researcher", graph=graph)
        return self._agent


agent_service = AgentService()