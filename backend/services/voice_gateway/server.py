"""
Codexa AI — Screen Mentor Phase 2.4.2: FastAPI Voice Gateway Server
Provides authenticated WebSocket endpoint /ws/mentor for bidirectional audio streaming
between the browser Screen Mentor and the genuine original JarvisLive engine.
"""

from __future__ import annotations

import asyncio
import json
from contextlib import asynccontextmanager
from typing import Any

import hmac
from fastapi import FastAPI, Header, HTTPException, Query, WebSocket, WebSocketDisconnect, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from .audio_protocol import (
    make_error_event,
    make_ready_event,
    make_status_event,
    validate_input_pcm_frame,
)
from .authentication import generate_ticket, validate_and_consume_ticket
from .configuration import (
    ALLOWED_ORIGINS,
    GATEWAY_HOST,
    GATEWAY_PORT,
    GEMINI_API_KEY,
    GEMINI_LIVE_MODEL,
    INTERNAL_SECRET,
)
from .session_manager import session_manager


@asynccontextmanager
async def lifespan(_: FastAPI):
    print(f"[VoiceGateway] [START] Genuine JARVIS Voice Gateway starting on {GATEWAY_HOST}:{GATEWAY_PORT}")
    print(f"[VoiceGateway] [CONFIG] Model: {GEMINI_LIVE_MODEL} | API Key configured: {bool(GEMINI_API_KEY)}")
    yield
    print("[VoiceGateway] [SHUTDOWN] Shutting down all active JARVIS voice sessions...")
    await session_manager.close_all()


app = FastAPI(
    title="Codexa Screen Mentor — Genuine JARVIS Voice Gateway",
    version="2.4.2",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class TicketRequest(BaseModel):
    student_id: str
    student_name: str | None = None
    language: str = "en"
    ide_name: str = "Unknown IDE"


@app.get("/health")
async def health_check():
    """Health check endpoint indicating active original JARVIS runtime readiness."""
    return {
        "status": "ok",
        "engine": "JARVIS-Live-Original",
        "model": GEMINI_LIVE_MODEL,
        "active_sessions": session_manager.get_active_count(),
        "cloud_safe": True,
        "tool_declarations_disabled": True,
    }


@app.post("/api/ticket")
async def issue_ticket(
    payload: TicketRequest,
    x_internal_secret: str | None = Header(None, alias="X-Internal-Secret"),
):
    """
    Issues a short-lived single-use ticket for authenticated students.
    Only authorized internal server calls providing the verified X-Internal-Secret are permitted.
    """
    if not x_internal_secret or not hmac.compare_digest(x_internal_secret.encode("utf-8"), INTERNAL_SECRET.encode("utf-8")):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="UNAUTHORIZED_GATEWAY_ACCESS: Valid X-Internal-Secret required.",
        )
    ticket_data = generate_ticket(
        student_id=payload.student_id,
        student_name=payload.student_name,
        language=payload.language,
        ide_name=payload.ide_name,
    )
    return {"success": True, **ticket_data}


@app.websocket("/ws/mentor")
async def mentor_voice_socket(
    websocket: WebSocket,
    ticket: str | None = Query(None),
):
    """
    Authenticated WebSocket streaming endpoint.
    Bidirectional audio: 16 kHz Int16 PCM in -> Gemini Live -> 24 kHz Int16 PCM out.
    """
    # 1. Verify WebSocket Origin
    origin = websocket.headers.get("origin")
    if origin:
        normalized_origin = origin.rstrip("/")
        allowed_normalized = [o.rstrip("/") for o in ALLOWED_ORIGINS]
        if normalized_origin not in allowed_normalized:
            await websocket.close(code=status.WS_1008_POLICY_VIOLATION, reason="ORIGIN_NOT_ALLOWED")
            return

    # 2. Ticket validation (single-use, short-lived, thread-safe consumption)
    if not ticket:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION, reason="TICKET_REQUIRED")
        return

    student_data = validate_and_consume_ticket(ticket)
    if not student_data:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION, reason="INVALID_OR_EXPIRED_TICKET")
        return

    student_id = student_data["student_id"]
    student_name = student_data.get("student_name", "Student")
    ide_name = student_data.get("ide_name", "Unknown IDE")
    language = student_data.get("language", "en")

    await websocket.accept()

    # 2. Initialize genuine original JarvisLive session
    session = await session_manager.get_or_create(
        student_id=student_id,
        student_name=student_name,
        initial_ide=ide_name,
        language=language,
    )

    # 3. Emit ready event
    ready_evt = make_ready_event(student_name, ide_name, language)
    await websocket.send_json(ready_evt)

    # 4. Outbound event streaming task (JARVIS -> WebSocket client)
    async def sender_loop():
        try:
            while True:
                event = await session.event_queue.get()
                if event is None:
                    break
                await websocket.send_json(event)
        except (WebSocketDisconnect, asyncio.CancelledError):
            pass
        except Exception as exc:
            print(f"[VoiceGateway] [WARN] Sender loop warning: {exc}")

    sender_task = asyncio.create_task(sender_loop())

    # 5. Start original JARVIS background runtime
    await session.start()

    # 6. Inbound receiver loop (Browser -> JARVIS)
    try:
        while True:
            message = await websocket.receive()

            # Case A: Binary 16 kHz Int16 PCM microphone chunk
            if message.get("bytes") is not None:
                pcm_bytes = message["bytes"]
                is_valid, reason = validate_input_pcm_frame(pcm_bytes)
                if not is_valid:
                    await websocket.send_json(make_error_event(reason, "Invalid PCM audio frame"))
                    continue
                await session.send_audio_chunk(pcm_bytes)
                continue

            # Case B: JSON command / context event
            raw_text = message.get("text")
            if not raw_text:
                continue

            try:
                event = json.loads(raw_text)
            except json.JSONDecodeError:
                await websocket.send_json(make_error_event("BAD_JSON", "Malformed JSON event"))
                continue

            event_type = event.get("type")

            if event_type == "audio":
                # Fallback base64 audio chunk
                import base64
                b64_data = event.get("data", "")
                try:
                    pcm_bytes = base64.b64decode(b64_data)
                    is_valid, reason = validate_input_pcm_frame(pcm_bytes)
                    if is_valid:
                        await session.send_audio_chunk(pcm_bytes)
                except Exception:
                    pass

            elif event_type == "context_update":
                # Screen Mentor IDE recognition update
                ide = str(event.get("ide_name") or "Unknown IDE")
                confidence = float(event.get("confidence") or 0.0)
                details = str(event.get("details") or "")
                extra = {
                    "language": str(event.get("language") or "Unknown"),
                    "framework": str(event.get("framework") or "None"),
                    "domain": str(event.get("domain") or "general_programming"),
                    "active_file": event.get("active_file"),
                    "errors": event.get("errors") or [],
                }
                await session.send_context_update(ide, confidence, details, extra)

            elif event_type == "text":
                # Ask Codexa text query
                content = str(event.get("content") or "")
                if content:
                    await session.send_text_query(content)

            elif event_type == "error_alert":
                # Screen Mentor Proactive Error Intervention
                error_data = event.get("error") or event
                await session.send_error_alert(error_data)

            elif event_type == "user_interruption":
                # Fast user barge-in (< 100ms)
                await session.handle_user_interruption()

            elif event_type == "mute":
                # Microphone / Speaker mute state
                muted = bool(event.get("muted", True))
                session.set_muted(muted)

            elif event_type == "set_language":
                requested_lang = str(event.get("language") or "en").lower().strip()
                if requested_lang in ("en", "te", "hi"):
                    await session.set_language(requested_lang)

            elif event_type == "ping":
                # Heartbeat keepalive
                await websocket.send_json({"type": "pong", "timestamp": event.get("timestamp")})

            elif event_type == "close":
                break

    except (WebSocketDisconnect, asyncio.CancelledError):
        pass
    except Exception as exc:
        print(f"[VoiceGateway] [WARN] Receiver loop error: {exc}")
    finally:
        sender_task.cancel()
        try:
            await sender_task
        except (asyncio.CancelledError, Exception):
            pass
        await session_manager.remove(student_id, session)
        try:
            await websocket.close()
        except Exception:
            pass
