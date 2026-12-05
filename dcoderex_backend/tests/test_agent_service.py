"""Unit tests for AgentService."""

from unittest.mock import MagicMock, patch

from dcoderex_backend.application.agent_service import AgentService, GuidanceAgent


def test_get_graph_returns_compiled_graph():
    service = AgentService()
    with patch("dcoderex_backend.application.agent_service.create_agent") as mock_create:
        mock_graph = MagicMock()
        mock_create.return_value = mock_graph
        graph = service.get_graph()
        assert graph == mock_graph
        mock_create.assert_called_once()


def test_get_graph_cached():
    service = AgentService()
    with patch("dcoderex_backend.application.agent_service.create_agent") as mock_create:
        mock_graph = MagicMock()
        mock_create.return_value = mock_graph
        service.get_graph()
        service.get_graph()
        mock_create.assert_called_once()


def test_get_agent_returns_guidance_agent():
    service = AgentService()
    with patch.object(service, "get_graph") as mock_get_graph:
        mock_graph = MagicMock()
        mock_get_graph.return_value = mock_graph
        agent = service.get_agent()
        assert isinstance(agent, GuidanceAgent)
        assert agent.name == "researcher"


def test_get_agent_cached():
    service = AgentService()
    with patch.object(service, "get_graph") as mock_get_graph:
        mock_graph = MagicMock()
        mock_get_graph.return_value = mock_graph
        service.get_agent()
        service.get_agent()
        mock_get_graph.assert_called_once()