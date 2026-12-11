"""Local command line for Avatar Factory."""
import argparse
import fcntl
import json
import logging
import os
import platform
import re
import shutil
import struct
import subprocess
import tempfile
import zlib
from pathlib import Path

from factory.providers import check_glb, digest, generate

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "playground/public/assets"


def blender_binary():
    configured = os.environ.get("BLENDER_BIN")
    if configured:
        return shutil.which(configured)
    local = ROOT / ".tools/Blender.app/Contents/MacOS/Blender"
    if local.is_file():
        return str(local)
    app = Path("/Applications/Blender.app/Contents/MacOS/Blender")
    return shutil.which("blender") or (str(app) if app.is_file() else None)


def doctor():
    paths = {
        "python": shutil.which("python3"), "blender": blender_binary(),
        "node": shutil.which("node"), "pnpm": shutil.which("pnpm"),
        "gltf-transform": str(ROOT / "node_modules/.bin/gltf-transform"),
    }
    for key, path in paths.items():
        paths[key] = path if path and Path(path).exists() else None
    print(json.dumps({"system": platform.system(), "arch": platform.machine(), **paths}, indent=2))
    return all(paths.values())


def png_dimensions(path):
    if path.stat().st_size > 20_000_000:
        raise ValueError("A referência PNG excede 20 MB.")
    data = path.read_bytes()
    if data[:16] != b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR" or len(data) < 33:
        raise ValueError("A referência tem de ser um PNG.")
    dimensions = struct.unpack(">II", data[16:24])
    offset = 8
    has_pixels = False
    while offset + 12 <= len(data):
        size, kind = struct.unpack_from(">I4s", data, offset)
        end = offset + size + 8
        if end + 4 > len(data) or zlib.crc32(data[offset + 4:end]) != struct.unpack_from(">I", data, end)[0]:
            break
        offset = end + 4
        if kind == b"IDAT" and size:
            has_pixels = True
        if kind == b"IEND" and not size and has_pixels and offset == len(data):
            return dimensions
    raise ValueError("PNG truncado ou com integridade inválida.")


def read_spec(file):
    spec = json.loads(file.read_text())
    if not isinstance(spec, dict):
        raise ValueError("O manifesto tem de ser um objeto JSON.")
    for key in ("id", "version"):
        if not re.fullmatch(r"[a-z0-9][a-z0-9.-]{0,63}", spec.get(key, "")):
            raise ValueError(f"{key} inválido.")
    if spec.get("schemaVersion") != 1 or spec.get("provider") not in {"local-import", "local-command", "meshy"}:
        raise ValueError("Versão do manifesto ou fornecedor inválido.")
    if spec.get("template") not in {"masculine", "feminine", "diverse"}:
        raise ValueError("Template inválido.")
    if spec.get("profile", "import") not in {"football-reference", "import"}:
        raise ValueError("Perfil de importação inválido.")
    if spec.get("profile") == "football-reference":
        if spec["provider"] != "local-import" or not spec.get("hair"):
            raise ValueError("O perfil football-reference exige uma base local e um GLB de cabelo.")
        appearance = spec.get("appearance")
        if not isinstance(appearance, dict):
            raise ValueError("Perfil visual em falta.")
        for color in ("skinColor", "hairColor", "kitColor", "trimColor"):
            if not isinstance(appearance.get(color), str) or not re.fullmatch(r"#[a-fA-F0-9]{6}", appearance[color]):
                raise ValueError(f"{color} tem de ser uma cor hexadecimal sRGB.")
        if appearance.get("hairStyle") not in {"parted", "curls", "ponytail", "braids"}:
            raise ValueError("Penteado inválido.")
        for control in ("jawScale", "torsoScale"):
            value = appearance.get(control)
            if type(value) not in {int, float} or not .85 <= value <= 1.15:
                raise ValueError(f"{control} fora do intervalo de 0,85 a 1,15.")
    if spec.get("sourceForward", "+Y") not in {"+Y", "-Y", "+X", "-X"}:
        raise ValueError("Eixo frontal inválido.")
    height = spec.get("heightMeters", 1.8)
    if type(height) not in {int, float} or not 1.2 <= height <= 2.4:
        raise ValueError("Altura fora do intervalo de 1,20 a 2,40 m.")
    spec["heightMeters"] = height
    if bool(spec.get("animation")) != bool(spec.get("boneMap")):
        raise ValueError("Indica animation e boneMap em conjunto.")
    if "existingMeshyTask" in spec and (spec["provider"] != "meshy" or
                                       not re.fullmatch(r"[a-zA-Z0-9-]{8,80}", spec["existingMeshyTask"])):
        raise ValueError("existingMeshyTask inválido.")
    for key in ("reference", "source", "hair", "animation", "boneMap"):
        if key in spec:
            path = (file.parent / spec[key]).resolve(strict=True)
            spec[key] = str(path)
    width, height = png_dimensions(Path(spec["reference"]))
    if min(width, height) < 32 or width * height > 178_956_970:
        raise ValueError("Dimensões inválidas para a referência PNG.")
    if spec["provider"] == "local-import" and not spec.get("source"):
        raise ValueError("O GLB de origem é obrigatório.")
    for key in ("source", "hair", "animation"):
        if key in spec:
            check_glb(Path(spec[key]), require_mesh=(key != "animation"))
    if "boneMap" in spec:
        mapping = json.loads(Path(spec["boneMap"]).read_text())
        if not isinstance(mapping, dict) or not mapping or not all(isinstance(value, str) and value for value in mapping.values()):
            raise ValueError("boneMap tem de mapear nomes de ossos.")
    if spec["provider"] == "local-command":
        command = spec.get("command")
        if not isinstance(command, list) or not command or not all(isinstance(arg, str) and arg for arg in command):
            raise ValueError("O fornecedor local exige command como lista de argumentos.")
        if not isinstance(spec.get("providerVersion"), str) or not spec["providerVersion"]:
            raise ValueError("O fornecedor local exige providerVersion para versionar o cache.")
    return spec


def render(spec, source, stage, views, blender):
    config = stage / "job.json"
    config.write_text(json.dumps({**spec, "generated": str(source), "stage": str(stage), "views": views}))
    # Blender and Node subprocesses do not receive the generation credential.
    env = {key: value for key, value in os.environ.items() if key != "MESHY_API_KEY"}
    subprocess.run([blender, "-b", "--factory-startup", "-t", "4", "--python-exit-code", "1",
                    "--python", str(ROOT / "blender/process.py"), "--", str(config)],
                   check=True, env=env, timeout=1200)
    subprocess.run(["node", str(ROOT / "scripts/prepare-glb.mjs"), str(stage)],
                   check=True, env=env, timeout=300)


def build(file, args):
    spec = read_spec(file)
    logging.info("%s %s [%s]", spec["id"], spec["version"], spec["provider"])
    if args.dry_run:
        logging.info("Simulação: PNG validado; geração, Blender, otimização e publicação planeados.")
        return True
    blender = blender_binary()
    if not blender or not (ROOT / "node_modules/@gltf-transform").is_dir():
        raise ValueError("Instala as dependências e indica BLENDER_BIN quando necessário.")
    work = ROOT / ".work"
    work.mkdir(exist_ok=True)
    with (work / f"{spec['id']}.lock").open("a") as lock, tempfile.TemporaryDirectory(dir=work) as temporary:
        fcntl.flock(lock, fcntl.LOCK_EX)
        source, cache_key = generate(spec, ROOT / ".cache", args.allow_paid)
        stage = Path(temporary)
        render(spec, source, stage, args.views, blender)
        quality = json.loads((stage / "quality.json").read_text())
        metadata = json.loads((stage / "blender.json").read_text())
        structural_pass = not quality["errors"]
        dest = ASSETS / spec["id"] if structural_pass else work / "rejected" / spec["id"]
        dest.mkdir(parents=True, exist_ok=True)
        (dest / "manifest.json").unlink(missing_ok=True)
        manifest = {
            "schemaVersion": 1, "id": spec["id"], "version": spec["version"],
            "template": spec["template"], "provider": spec["provider"], "generationCacheKey": cache_key,
            "referenceSha256": digest(Path(spec["reference"])), "sourceSha256": digest(source),
            "assetSha256": digest(stage / "avatar.glb"), "sourceLicense": spec.get("sourceLicense"),
            "status": "needs-art-review" if structural_pass else "incompatible",
            "model": "avatar.glb", "quality": "quality.json", "thumbnail": "thumbnail.png",
            "geometryMethod": "reference-guided-fit" if spec.get("profile") == "football-reference" else "import",
            "appearance": spec.get("appearance"),
            "inputSha256": {key: digest(Path(spec[key])) for key in ("hair", "animation", "boneMap") if key in spec},
            "rig": quality["rig"], "modules": quality["modules"],
            "morphs": quality["morphs"], "animations": quality["animations"],
            "turntable": [f"turntable/{frame:02d}.png" for frame in range(args.views)],
            **metadata,
        }
        for name in ("avatar.glb", "quality.json", "thumbnail.png"):
            (stage / name).replace(dest / name)
        if (stage / "turntable").exists():
            (dest / "turntable").mkdir(exist_ok=True)
            for image in (dest / "turntable").glob("*.png"):
                image.unlink()
            for image in (stage / "turntable").glob("*.png"):
                image.replace(dest / "turntable" / image.name)
        (stage / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")
        (stage / "manifest.json").replace(dest / "manifest.json")
        logging.info("%s: %s (%s)", spec["id"], manifest["status"], dest.relative_to(ROOT))
        return structural_pass


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="action", required=True)
    commands.add_parser("doctor")
    job = commands.add_parser("build")
    job.add_argument("manifests", nargs="+", type=Path)
    job.add_argument("--dry-run", action="store_true")
    job.add_argument("--allow-paid", action="store_true", help="Autoriza novos pedidos Meshy neste lote.")
    job.add_argument("--views", type=int, default=8, choices=range(1, 25), metavar="1–24")
    args = parser.parse_args()
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    if args.action == "doctor":
        return 0 if doctor() else 1
    passed = True
    for file in args.manifests:
        try:
            passed = build(file.resolve(), args) and passed
        except subprocess.CalledProcessError as error:
            logging.error("%s: subprocesso terminou com código %d", file.name, error.returncode)
            passed = False
        except subprocess.TimeoutExpired:
            logging.error("%s: tempo de execução excedido", file.name)
            passed = False
        except (OSError, ValueError, RuntimeError, KeyError, TypeError) as error:
            logging.error("%s: %s", file.name, error)
            passed = False
    return 0 if passed else 1


if __name__ == "__main__":
    raise SystemExit(main())
