"""Image-to-3D providers. Secrets stay in the provider process."""
import base64
import hashlib
import json
import logging
import os
import shutil
import struct
import subprocess
import time
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import HTTPRedirectHandler, Request, build_opener


def digest(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def check_glb(path, *, require_mesh=True):
    error = ValueError("O fornecedor não devolveu um GLB 2.0 autocontido.")
    with path.open("rb") as stream:
        header = stream.read(20)
        if len(header) != 20:
            raise error
        magic, version, length, json_length, chunk = struct.unpack("<4sIII4s", header)
        if (magic, version, length, chunk) != (b"glTF", 2, path.stat().st_size, b"JSON"):
            raise error
        if not 4 <= json_length <= min(16 * 1024 * 1024, length - 20) or json_length % 4:
            raise error
        document = json.loads(stream.read(json_length))
        if not isinstance(document, dict) or document.get("asset", {}).get("version") != "2.0":
            raise error
        if require_mesh and not document.get("meshes"):
            raise error
        for item in [*document.get("buffers", []), *document.get("images", [])]:
            uri = item.get("uri")
            if uri is not None and not uri.startswith("data:"):
                raise error
        if length - stream.tell() < 8:
            raise error
        binary_length, chunk = struct.unpack("<I4s", stream.read(8))
        if chunk != b"BIN\x00" or binary_length != length - stream.tell():
            raise error


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def mesh_request(url, *, key=None, payload=None, binary=False):
    headers = {"Authorization": f"Bearer {key}"} if key else {}
    data = None
    if payload is not None:
        headers["Content-Type"] = "application/json"
        data = json.dumps(payload).encode()
    opener = build_opener(NoRedirect())
    try:
        with opener.open(Request(url, data=data, headers=headers), timeout=45) as response:
            limit = 128 * 1024 * 1024 if binary else 2 * 1024 * 1024
            content = response.read(limit + 1)
            if len(content) > limit:
                raise ValueError("Resposta Meshy acima do limite.")
            return content if binary else json.loads(content)
    except HTTPError as error:
        raise RuntimeError(f"Meshy respondeu com HTTP {error.code}.") from None
    except (URLError, TimeoutError, ValueError):
        raise RuntimeError("Não foi possível ler a resposta Meshy.") from None


def generate_meshy(reference, output, options, allow_paid, task_file, existing_task):
    import re
    from urllib.parse import urlsplit

    key = os.environ.get("MESHY_API_KEY")
    if not key:
        raise ValueError("Define MESHY_API_KEY no ambiente do processo.")
    base = "https://api.meshy.ai/openapi/v1/image-to-3d"
    pending = task_file.with_suffix(".pending")
    if task_file.exists():
        task = task_file.read_text().strip()
        if existing_task and existing_task != task:
            raise ValueError("O ID indicado difere da tarefa guardada no cache.")
    elif existing_task:
        task = existing_task
        task_file.write_text(task)
    elif pending.exists():
        raise ValueError("Submissão Meshy por reconciliar. Consulta o painel e indica existingMeshyTask.")
    else:
        if not allow_paid:
            raise ValueError("Uma nova geração Meshy exige --allow-paid.")
        pending.touch()
        task = mesh_request(base, key=key, payload={
            **options, "image_url": "data:image/png;base64," +
            base64.b64encode(reference.read_bytes()).decode(),
        }).get("result", "")
        if re.fullmatch(r"[a-zA-Z0-9-]{8,80}", task):
            task_file.write_text(task)
    if not re.fullmatch(r"[a-zA-Z0-9-]{8,80}", task):
        raise ValueError("Identificador de geração Meshy inválido.")
    pending.unlink(missing_ok=True)
    deadline = time.monotonic() + 900
    while time.monotonic() < deadline:
        status = mesh_request(f"{base}/{task}", key=key)
        if status["status"] == "SUCCEEDED":
            url = status.get("model_urls", {}).get("glb", "")
            parsed = urlsplit(url)
            if parsed.scheme != "https" or parsed.netloc != "assets.meshy.ai":
                raise ValueError("Origem Meshy inesperada para o GLB.")
            output.write_bytes(mesh_request(url, binary=True))
            return
        if status["status"] not in {"PENDING", "IN_PROGRESS"}:
            raise ValueError("A tarefa Meshy terminou sem um GLB. Consulta o painel Meshy.")
        time.sleep(8)
    raise TimeoutError("A tarefa Meshy continua pendente. Repete o comando para a recuperar.")


MESHY_OPTIONS = {
    "ai_model": "meshy-7.1", "enable_pbr": True, "should_texture": True,
    "should_remesh": True, "target_polycount": 35000, "pose_mode": "a-pose",
    "target_formats": ["glb"],
}


def generate(spec, cache, allow_paid):
    provider = spec["provider"]
    reference = Path(spec["reference"])
    source = Path(spec["source"]) if provider == "local-import" else None
    command = spec.get("command", [])
    options = MESHY_OPTIONS if provider == "meshy" else {}
    inputs = {
        "schema": 1, "provider": provider, "reference": digest(reference),
        "source": digest(source) if source else None, "command": command, "options": options,
        "providerVersion": spec.get("providerVersion"),
    }
    cache_key = hashlib.sha256(json.dumps(inputs, sort_keys=True).encode()).hexdigest()
    folder = cache / cache_key
    folder.mkdir(parents=True, exist_ok=True)
    output = folder / "generated.glb"
    # flock releases on process exit, including interruption.
    import fcntl
    with (folder / "lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        if output.exists():
            check_glb(output)
            logging.info("Geração em cache (%s)", cache_key[:12])
            return output, cache_key
        temp = folder / "generated.tmp.glb"
        try:
            if source:
                shutil.copyfile(source, temp)
            elif provider == "meshy":
                generate_meshy(reference, temp, options, allow_paid, folder / "meshy-task", spec.get("existingMeshyTask"))
            else:
                environment = {key: value for key, value in os.environ.items()
                               if key in {"PATH", "HOME", "TMPDIR", "LANG", "USER"}}
                result = subprocess.run(
                    [*command, str(reference), str(temp)], env=environment,
                    stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=1800,
                )
                if result.returncode:
                    raise RuntimeError("O fornecedor local terminou com erro.")
            check_glb(temp)
            temp.replace(output)
        finally:
            temp.unlink(missing_ok=True)
    return output, cache_key
