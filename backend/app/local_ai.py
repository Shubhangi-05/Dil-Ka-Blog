"""One on-demand, authenticated, loopback-only llama.cpp process per API worker."""
import asyncio
import os
from pathlib import Path
import secrets
import socket
import subprocess
from contextlib import asynccontextmanager

import httpx
from fastapi import HTTPException

ROOT = Path(__file__).resolve().parents[1] / ".local-ai"
MODEL = "Qwen3-1.7B-Q4_K_M"
BINARY = ROOT / "runtime" / ("llama-server.exe" if os.name == "nt" else "llama-server")
WEIGHTS = ROOT / (MODEL + ".gguf")


def installed():
    return BINARY.is_file() and WEIGHTS.is_file()


class LocalModel:
    def __init__(self):
        self.lock = asyncio.Lock()
        self.process = None
        self.timer = None

    def stop(self):
        if self.timer:
            self.timer.cancel()
        if self.process and self.process.poll() is None:
            self.process.terminate()
            try:
                self.process.wait(timeout=5)
            except subprocess.TimeoutExpired:
                self.process.kill()
                self.process.wait()
        self.process = None

    async def start(self, client):
        with socket.socket() as sock:
            sock.bind(("127.0.0.1", 0))
            port = sock.getsockname()[1]
        self.base = f"http://127.0.0.1:{port}"
        self.key = secrets.token_hex(32)
        try:
            self.process = subprocess.Popen(
                [str(BINARY), "-m", str(WEIGHTS), "--host", "127.0.0.1", "--port", str(port),
                 "--alias", MODEL, "--ctx-size", "4096", "--parallel", "1", "--threads", "3",
                 "--reasoning", "off", "--no-webui", "--no-warmup", "--log-disable"],
                env={"LLAMA_API_KEY": self.key, **{
                    k: v for k, v in os.environ.items() if not k.startswith("LLAMA_")
                }},
                creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
            )
            for _ in range(60):
                if self.process.poll() is not None:
                    break
                try:
                    if (await client.get(self.base + "/health", timeout=2)).is_success:
                        return
                except httpx.HTTPError:
                    pass
                await asyncio.sleep(1)
        except OSError:
            pass
        self.stop()
        raise HTTPException(503, "Local model failed to start. Check the installation and available memory.")

    async def complete(self, client, body):
        if self.lock.locked():
            raise HTTPException(429, "The local model is busy. Please try again in a moment.")
        async with self.lock:
            if self.timer:
                self.timer.cancel()
            try:
                if self.process is None or self.process.poll() is not None:
                    await self.start(client)
                return await client.post(
                    self.base + "/v1/chat/completions", json=body,
                    headers={"Authorization": "Bearer " + self.key},
                )
            except (asyncio.CancelledError, httpx.TimeoutException):
                self.stop()
                raise
            finally:
                self.timer = asyncio.get_running_loop().call_later(120, self.stop)


local = LocalModel()


@asynccontextmanager
async def lifespan(app):
    try:
        yield
    finally:
        local.stop()
