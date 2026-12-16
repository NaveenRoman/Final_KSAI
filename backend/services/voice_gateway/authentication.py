"""
Codexa AI — Screen Mentor Phase 2.4.2: WebSocket Ticket Authentication
Provides short-lived, single-use ticket issuance and cryptographic validation.
Prevents credential exposure and unauthorized WebSocket connection hijacking.
"""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import secrets
import time
import threading
from typing import Any

from .configuration import INTERNAL_SECRET, TICKET_TTL_SECONDS

# Thread-safe lock for atomic ticket consumption
_TICKET_LOCK = threading.Lock()

# Active in-memory ticket registry and consumed nonces for replay prevention
_ACTIVE_TICKETS: dict[str, dict[str, Any]] = {}
_CONSUMED_NONCES: dict[str, int] = {}
MAX_TRACKED_TICKETS = 2000


def _prune_expired(now: int) -> None:
    expired_nonces = [n for n, exp in _CONSUMED_NONCES.items() if exp < now]
    for n in expired_nonces:
        _CONSUMED_NONCES.pop(n, None)
    expired_tickets = [
        t for t, p in _ACTIVE_TICKETS.items() if int(p.get("expires_at", 0)) < now
    ]
    for t in expired_tickets:
        _ACTIVE_TICKETS.pop(t, None)
    while len(_ACTIVE_TICKETS) > MAX_TRACKED_TICKETS:
        oldest_ticket = next(iter(_ACTIVE_TICKETS))
        _ACTIVE_TICKETS.pop(oldest_ticket, None)


def generate_ticket(
    student_id: str,
    student_name: str | None = None,
    language: str = "en",
    ide_name: str = "Unknown IDE",
    ttl_seconds: int = TICKET_TTL_SECONDS,
) -> dict[str, Any]:
    """Generate a cryptographically signed, short-lived single-use WebSocket ticket."""
    now = int(time.time())
    expires_at = now + ttl_seconds
    nonce = secrets.token_hex(16)

    payload = {
        "student_id": str(student_id),
        "student_name": student_name or "Student",
        "language": language or "en",
        "ide_name": ide_name or "Unknown IDE",
        "issued_at": now,
        "expires_at": expires_at,
        "nonce": nonce,
    }

    payload_json = json.dumps(payload, separators=(",", ":"), sort_keys=True)
    signature = hmac.new(
        INTERNAL_SECRET.encode("utf-8"),
        payload_json.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()

    ticket_raw = f"{payload_json}.{signature}"
    ticket_b64 = base64.urlsafe_b64encode(ticket_raw.encode("utf-8")).decode("ascii")

    # Record in active cache with lock & pruning
    with _TICKET_LOCK:
        _prune_expired(now)
        _ACTIVE_TICKETS[ticket_b64] = payload

    return {
        "ticket": ticket_b64,
        "expires_at": expires_at,
        "student_id": student_id,
        "student_name": student_name,
    }


def validate_and_consume_ticket(ticket_b64: str) -> dict[str, Any] | None:
    """
    Validates a ticket's signature, expiry, and consumes it atomically.
    Returns the decoded ticket payload on success, or None on failure.
    Thread-safe to prevent concurrent race condition replay attacks.
    """
    if not ticket_b64 or not isinstance(ticket_b64, str):
        return None

    now = int(time.time())

    with _TICKET_LOCK:
        # 1. Prune expired nonces and tickets
        _prune_expired(now)

        # 2. Cryptographic decode & verification
        try:
            # Handle base64url without padding from Next.js (RFC 7515)
            rem = len(ticket_b64) % 4
            padded = ticket_b64 + ("=" * ((4 - rem) % 4))
            raw_bytes = base64.urlsafe_b64decode(padded.encode("ascii"))
            raw_str = raw_bytes.decode("utf-8")
            if "." not in raw_str:
                return None

            payload_json, provided_sig = raw_str.rsplit(".", 1)
            expected_sig = hmac.new(
                INTERNAL_SECRET.encode("utf-8"),
                payload_json.encode("utf-8"),
                hashlib.sha256,
            ).hexdigest()

            if not hmac.compare_digest(provided_sig, expected_sig):
                return None

            payload = json.loads(payload_json)

            # Validate expiration
            expires_at = payload.get("expires_at", 0)
            if expires_at < now:
                return None

            # Validate nonce was not previously consumed
            nonce = payload.get("nonce")
            if not nonce or nonce in _CONSUMED_NONCES:
                return None

            # Mark nonce as consumed atomically
            _CONSUMED_NONCES[nonce] = expires_at
            _ACTIVE_TICKETS.pop(ticket_b64, None)

            return payload
        except Exception:
            return None

