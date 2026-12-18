from flask import session, current_app
from itsdangerous import URLSafeTimedSerializer, BadSignature, SignatureExpired

_SESSION_TOKEN_SALT = "spaceloop-session-token"


def generate_session_token(user_id: int) -> str:
    """Create a cryptographically signed session token for cross-origin API auth."""
    serializer = URLSafeTimedSerializer(current_app.config["SECRET_KEY"], salt=_SESSION_TOKEN_SALT)
    return serializer.dumps({"uid": int(user_id)})


def verify_session_token(token: str, max_age: int = 7 * 86400) -> int | None:
    """Verify a signed session token and return the user id, or None if invalid/expired."""
    if not token or not isinstance(token, str):
        return None
    try:
        serializer = URLSafeTimedSerializer(current_app.config["SECRET_KEY"], salt=_SESSION_TOKEN_SALT)
        payload = serializer.loads(token, max_age=max_age)
        uid = payload.get("uid") if isinstance(payload, dict) else None
        return int(uid) if uid is not None else None
    except (BadSignature, SignatureExpired, ValueError, TypeError):
        return None


def get_active_context(user) -> str:
    """
    Returns the active UI context (host vs seeker) for the current user.
    Defaults to "host" for pure owners, and "seeker" for seekers/both.
    """
    stored = session.get("active_context")
    if stored in ("host", "seeker"):
        return stored

    if not user or not getattr(user, "is_authenticated", False):
        return "seeker"

    if getattr(user, "role", "") == "owner":
        return "host"
    return "seeker"


def set_active_context(user, target_context: str) -> bool:
    """
    Switches UI viewing perspective between host and seeker modes.
    Ensures user identity (current_user.id) remains unchanged.
    """
    target = (target_context or "").lower().strip()
    if target not in ("host", "seeker"):
        return False

    if not user or not getattr(user, "is_authenticated", False):
        return False

    # Check if user has host capability
    if target == "host":
        if not (getattr(user, "is_host", False) or getattr(user, "is_admin", False)):
            # User wants to act as host - allow them to enter host mode to create a listing
            # (which elevates capability through onboarding)
            pass

    session["active_context"] = target
    return True
