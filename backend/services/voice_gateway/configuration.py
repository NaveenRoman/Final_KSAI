"""
Codexa AI — Screen Mentor Phase 2.4.2: Voice Gateway Configuration
Manages environment variables, security boundaries, and model settings.
"""

from __future__ import annotations

import os
from pathlib import Path
from dotenv import load_dotenv

# Base paths
ROOT_DIR = Path(__file__).resolve().parents[3]
BACKEND_DIR = Path(__file__).resolve().parents[2]
JARVIS_DIR = ROOT_DIR / "external" / "jarvis-os"

# Load backend/.env first, then root .env
load_dotenv(BACKEND_DIR / ".env")
load_dotenv(ROOT_DIR / ".env")

# Network and Server Configuration
GATEWAY_HOST = os.getenv("VOICE_GATEWAY_HOST", "127.0.0.1")
GATEWAY_PORT = int(os.getenv("VOICE_GATEWAY_PORT", "8765"))
ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "VOICE_GATEWAY_ALLOWED_ORIGINS",
        "http://localhost:3000,http://127.0.0.1:3000,http://localhost:8765",
    ).split(",")
    if origin.strip()
]

# Security Secrets
GEMINI_API_KEY = (
    os.getenv("GEMINI_API_KEY")
    or os.getenv("GOOGLE_API_KEY")
    or ""
).strip()

INTERNAL_SECRET = (
    os.getenv("INTERNAL_API_SECRET")
    or os.getenv("STUDENT_SIGNING_SECRET")
    or ""
).strip()

if not INTERNAL_SECRET:
    raise RuntimeError(
        "FATAL: Missing required INTERNAL_API_SECRET or STUDENT_SIGNING_SECRET in environment configuration."
    )

# Gemini Live Model
DEFAULT_LIVE_MODEL = "models/gemini-2.5-flash-native-audio-preview-12-2025"
GEMINI_LIVE_MODEL = os.getenv("GEMINI_LIVE_MODEL", DEFAULT_LIVE_MODEL).strip() or DEFAULT_LIVE_MODEL

# Audio Protocol Constraints
INPUT_SAMPLE_RATE = 16000  # 16 kHz Int16 mono PCM from browser
OUTPUT_SAMPLE_RATE = 24000  # 24 kHz Int16 mono PCM to browser
MAX_AUDIO_CHUNK_BYTES = 32768  # Bounded frame limit (~1 second of 16kHz Int16)
TICKET_TTL_SECONDS = 60  # Short-lived WebSocket ticket validity window
MAX_CONCURRENT_SESSIONS_PER_STUDENT = 1
