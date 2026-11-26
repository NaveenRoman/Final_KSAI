"""
Codexa AI — Screen Mentor Phase 2.4.2: Session Manager
Tracks and isolates active student voice sessions, preventing duplicate instances.
"""

from __future__ import annotations

import asyncio
from typing import Any

from .jarvis_provider import GenuineJarvisSession


class VoiceSessionManager:
    def __init__(self):
        self._sessions: dict[str, GenuineJarvisSession] = {}
        self._lock = asyncio.Lock()

    async def get_or_create(
        self,
        student_id: str,
        student_name: str,
        initial_ide: str = "Unknown IDE",
        language: str = "en",
    ) -> GenuineJarvisSession:
        async with self._lock:
            # Terminate and replace any prior session for this student
            existing = self._sessions.pop(student_id, None)
            if existing:
                await existing.close()

            session = GenuineJarvisSession(
                student_id=student_id,
                student_name=student_name,
                initial_ide=initial_ide,
                language=language,
            )
            self._sessions[student_id] = session
            return session

    async def remove(self, student_id: str, session: GenuineJarvisSession) -> None:
        async with self._lock:
            current = self._sessions.get(student_id)
            if current is session:
                self._sessions.pop(student_id, None)
                await session.close()

    async def close_all(self) -> None:
        async with self._lock:
            sessions = list(self._sessions.values())
            self._sessions.clear()
        for s in sessions:
            await s.close()

    def get_active_count(self) -> int:
        return len(self._sessions)


# Global singleton manager
session_manager = VoiceSessionManager()
