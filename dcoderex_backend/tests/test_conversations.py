"""Integration tests for REST conversation CRUD endpoints."""

from fastapi.testclient import TestClient

from dcoderex_backend.main import create_app


def test_conversation_crud_flow():
    app = create_app()
    client = TestClient(app)

    # Create
    r = client.post("/api/v1/conversations/")
    assert r.status_code == 200
    session_id = r.json()["session_id"]
    assert "created_at" in r.json()

    # List
    r = client.get("/api/v1/conversations/")
    assert r.status_code == 200
    assert len(r.json()) == 1

    # Get
    r = client.get(f"/api/v1/conversations/{session_id}")
    assert r.status_code == 200
    assert r.json()["session_id"] == session_id
    assert r.json()["message_count"] == 0

    # Get messages
    r = client.get(f"/api/v1/conversations/{session_id}/messages")
    assert r.status_code == 200
    assert r.json()["messages"] == []

    # Delete
    r = client.delete(f"/api/v1/conversations/{session_id}")
    assert r.status_code == 200

    # Verify deleted
    r = client.get(f"/api/v1/conversations/{session_id}")
    assert r.status_code == 404


def test_get_nonexistent_conversation():
    app = create_app()
    client = TestClient(app)
    r = client.get("/api/v1/conversations/nonexistent-id")
    assert r.status_code == 404


def test_delete_nonexistent_conversation():
    app = create_app()
    client = TestClient(app)
    r = client.delete("/api/v1/conversations/nonexistent-id")
    assert r.status_code == 404


def test_health_check():
    app = create_app()
    client = TestClient(app)
    r = client.get("/api/v1/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"