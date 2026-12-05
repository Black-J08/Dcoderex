"""Application-specific exceptions."""


class AgentError(Exception):
    """Raised when the agent fails to process a request."""


class SessionNotFound(Exception):
    """Raised when a requested session does not exist."""


class ValidationError(Exception):
    """Raised when input validation fails."""