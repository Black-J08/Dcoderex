"""Unit tests for SessionService."""

import pytest

from dcoderex_backend.application.session_service import (
    SessionService,
)
from dcoderex_backend.core.exceptions import SessionNotFound


def test_create_session():
    service = SessionService()
    session = service.create()
    assert session.session_id is not None
    assert session.created_at is not None
    assert session.messages == []


def test_get_session():
    service = SessionService()
    session = service.create()
    retrieved = service.get(session.session_id)
    assert retrieved.session_id == session.session_id


def test_get_nonexistent_session():
    service = SessionService()
    with pytest.raises(SessionNotFound):
        service.get("nonexistent-id")


def test_list_sessions():
    service = SessionService()
    service.create()
    service.create()
    sessions = service.list_sessions()
    assert len(sessions) == 2


def test_delete_session():
    service = SessionService()
    session = service.create()
    service.delete(session.session_id)
    with pytest.raises(SessionNotFound):
        service.get(session.session_id)


def test_add_message():
    service = SessionService()
    session = service.create()
    service.add_message(session.session_id, "user", "Hello")
    messages = service.get_messages(session.session_id)
    assert len(messages) == 1
    assert messages[0]["role"] == "user"
    assert messages[0]["content"] == "Hello"


def test_get_messages_nonexistent_session():
    service = SessionService()
    with pytest.raises(SessionNotFound):
        service.get_messages("nonexistent-id")