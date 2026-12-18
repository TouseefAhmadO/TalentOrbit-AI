"""Install the optional Qwen model locally. Resume incomplete transfers."""
from pathlib import Path
from hashlib import sha256
import subprocess

folder = Path(__file__).resolve().parent
model = folder / "model.gguf"
part = folder / "model.gguf.partial"
url = "https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/main/qwen2.5-0.5b-instruct-q4_k_m.gguf"
expected = "74a4da8c9fdbcd15bd1f6d01d621410d31c6fc00986f5eb687824e7b93d7a9db"

def verify(path):
    checksum = sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1024*1024), b""):
            checksum.update(block)
    return checksum.hexdigest() == expected

if model.exists() and verify(model):
    print("Verified existing model.")
else:
    subprocess.run(["curl","-fL","--retry","3","-C","-","-o",str(part),url],check=True)
    if not verify(part):
        raise SystemExit("Checksum mismatch. Remove the partial file and retry.")
    part.replace(model)
    print("Verified and installed Qwen.")
