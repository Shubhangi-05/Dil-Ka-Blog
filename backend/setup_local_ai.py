"""Install pinned Windows x64 CPU binaries and Qwen weights. No administrator access needed."""
import hashlib
import os
from pathlib import Path
import platform
import subprocess
from zipfile import ZipFile

LOCAL = Path(__file__).resolve().parent / ".local-ai"


def fetch(name, url, checksum):
    path = LOCAL / name
    if not path.is_file():
        partial = path.with_suffix(".part")
        subprocess.run(["curl.exe", "-fL", "--retry", "3", "-C", "-", "-o", str(partial), url], check=True)
    else:
        partial = path
    with partial.open("rb") as data:
        if hashlib.file_digest(data, "sha256").hexdigest() != checksum:
            raise SystemExit(f"Checksum mismatch for {partial}. Remove the incomplete file before retrying.")
    if partial != path:
        partial.replace(path)
    return path


if __name__ == "__main__":
    if os.name != "nt" or platform.machine().lower() not in {"amd64", "x86_64"}:
        raise SystemExit("This installer targets Windows x64. See README for other hosts.")
    LOCAL.mkdir(exist_ok=True)
    archive = fetch("runtime.zip",
                    "https://github.com/ggml-org/llama.cpp/releases/download/b13759/llama-b13759-bin-win-cpu-x64.zip",
                    "d19bc55b02fa0d1ed29f3b7b5330b3b710a50a1c8bc63321d8b9d47fa9530027")
    with ZipFile(archive) as z:
        z.extractall(LOCAL / "runtime")
    fetch("Qwen3-1.7B-Q4_K_M.gguf",
          "https://huggingface.co/unsloth/Qwen3-1.7B-GGUF/resolve/d7f544eead698dbd1f15126ef60b45a1e1933222/Qwen3-1.7B-Q4_K_M.gguf",
          "b139949c5bd74937ad8ed8c8cf3d9ffb1e99c866c823204dc42c0d91fa181897")
    print("Local model ready. Set AI_LOCAL=true in backend/.env and restart FastAPI.")
