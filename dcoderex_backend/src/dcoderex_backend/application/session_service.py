"""In-memory session management for conversation state."""

import builtins
import time
import uuid

from dcoderex_backend.core.exceptions import SessionNotFound


class ConversationState:
    """Holds conversation metadata and message history for a single session."""

    def __init__(self, session_id: str):
        self.session_id = session_id
        self.created_at = time.time()
        self.messages: list[dict] = []

    def add_message(self, role: str, content: str) -> None:
        self.messages.append({"role": role, "content": content, "timestamp": time.time()})

    def get_messages(self) -> list[dict]:
        return list(self.messages)


class SessionService:
    """In-memory store for conversation sessions."""

    def __init__(self):
        self._sessions: dict[str, ConversationState] = {}

    def create(self) -> ConversationState:
        session_id = str(uuid.uuid4())
        session = ConversationState(session_id)
        self._sessions[session_id] = session
        return session

    def get(self, session_id: str) -> ConversationState:
        session = self._sessions.get(session_id)
        if session is None:
            raise SessionNotFound(f"Session {session_id} not found")
        return session

    def list_sessions(self) -> list[ConversationState]:
        return list(self._sessions.values())

    def delete(self, session_id: str) -> None:
        if session_id not in self._sessions:
            raise SessionNotFound(f"Session {session_id} not found")
        del self._sessions[session_id]

    def add_message(self, session_id: str, role: str, content: str) -> None:
        session = self.get(session_id)
        session.add_message(role, content)

    def get_messages(self, session_id: str) -> list[dict]:
        session = self.get(session_id)
        return session.get_messages()


session_service = SessionService()