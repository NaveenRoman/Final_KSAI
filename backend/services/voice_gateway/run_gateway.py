"""
Codexa AI — Screen Mentor Phase 2.4.2: Voice Gateway Runner
Executable launcher for genuine JARVIS voice gateway.
Usage:
    python backend/services/voice_gateway/run_gateway.py
"""

import sys
from pathlib import Path

# Configure UTF-8 on Windows standard streams
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")

# Ensure root directory is on PYTHONPATH
ROOT_DIR = Path(__file__).resolve().parents[3]
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

import uvicorn
from backend.services.voice_gateway.configuration import GATEWAY_HOST, GATEWAY_PORT

if __name__ == "__main__":
    uvicorn.run(
        "backend.services.voice_gateway.server:app",
        host=GATEWAY_HOST,
        port=GATEWAY_PORT,
        log_level="info",
        reload=False,
    )
