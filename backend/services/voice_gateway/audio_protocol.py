"""
Codexa AI — Screen Mentor Phase 2.4.2: Audio Protocol & Framing
Handles PCM audio format validation, frame bounds, and protocol events.
"""

from __future__ import annotations

import base64
from datetime import datetime, timezone
from typing import Any

from .configuration import (
    INPUT_SAMPLE_RATE,
    MAX_AUDIO_CHUNK_BYTES,
    OUTPUT_SAMPLE_RATE,
)


def validate_input_pcm_frame(data: bytes) -> tuple[bool, str]:
    """
    Validates incoming browser microphone audio frame.
    Must be signed 16-bit little-endian mono PCM @ 16 kHz.
    """
    if not data:
        return False, "EMPTY_FRAME"

    if len(data) > MAX_AUDIO_CHUNK_BYTES:
        return False, f"OVERSIZED_FRAME: {len(data)} > {MAX_AUDIO_CHUNK_BYTES}"

    # Int16 samples must be aligned to 2 bytes
    if len(data) % 2 != 0:
        return False, f"UNALIGNED_PCM_FRAME: {len(data)} bytes is not a multiple of 2"

    return True, "OK"


def make_ready_event(student_name: str, ide_name: str, language: str) -> dict[str, Any]:
    return {
        "type": "ready",
        "provider": "JARVIS-Live-Original",
        "audio": {
            "input_rate": INPUT_SAMPLE_RATE,
            "output_rate": OUTPUT_SAMPLE_RATE,
            "encoding": "pcm_s16le",
            "channels": 1,
        },
        "student_name": student_name,
        "ide_name": ide_name,
        "language": language,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


def make_status_event(state: str) -> dict[str, Any]:
    return {
        "type": "status",
        "state": str(state).upper(),
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


def make_transcript_event(text: str, role: str = "assistant", is_final: bool = False) -> dict[str, Any]:
    return {
        "type": "transcript",
        "role": role,
        "content": str(text),
        "final": is_final,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


def make_interrupted_event() -> dict[str, Any]:
    return {
        "type": "interrupted",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


def make_audio_event(data: bytes) -> dict[str, Any]:
    return {
        "type": "audio",
        "mime_type": f"audio/pcm;rate={OUTPUT_SAMPLE_RATE}",
        "data": base64.b64encode(data).decode("ascii"),
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


def make_error_event(code: str, message: str) -> dict[str, Any]:
    return {
        "type": "error",
        "code": code,
        "message": message,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
