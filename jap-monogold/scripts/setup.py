"""Bootstrap a user-local environment outside the shared skill folder."""
import os, shutil, subprocess, sys, venv
from pathlib import Path
from argparse import ArgumentParser

root = Path(__file__).resolve().parents[1]
env = Path.home() / ".jap-monogold" / "venv"
python = env / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
parser = ArgumentParser(description=__doc__)
parser.add_argument("--check", action="store_true", help="Only verify the installed environment and cached model")
args = parser.parse_args()
if sys.version_info < (3, 10):
    sys.exit("Use Python 3.10 or newer. Python 3.12 is recommended.")
missing = []
for name in ["ffmpeg", "ffprobe", "node"]:
    if not shutil.which(name):
        missing.append(name)
        continue
    output = subprocess.check_output([name, "--version" if name=="node" else "-version"], text=True)
    print(output.splitlines()[0], flush=True)
if missing:
    sys.exit("Missing from PATH: " + ", ".join(missing) + ". Follow SKILL.md and reopen your terminal.")
subprocess.run(["node", "-e", "if(typeof require(process.argv[1]).draw !== 'function') process.exit(1)", str(root / "text animation" / "Text-Animations.js")], check=True)
if not args.check:
    if not python.exists():
        venv.create(env, with_pip=True)
    subprocess.run([str(python), "-m", "pip", "install", "faster-whisper==1.2.1", "av==18.1.0", "numpy", "Pillow", "opencv-python-headless", "resvg-py"], check=True)
if not python.exists():
    sys.exit("Run setup.py without --check first.")
print("Using", python, flush=True)
probe = """
import sys, av, cv2, numpy, PIL, resvg_py
from faster_whisper.utils import download_model
from faster_whisper import WhisperModel
assert av.__version__=="18.1.0", "Run setup.py without --check to repair PyAV"
folder=download_model("large-v3",local_files_only=sys.argv[1]=="check")
print("Large V3 folder",folder,flush=True)
model=WhisperModel(folder, device="cpu", compute_type="int8",local_files_only=True)
assert {"bn","en"}.issubset(model.supported_languages)
print("Ready for local transcription")
"""
subprocess.run([str(python), "-c", probe, "check" if args.check else "install"], check=True)

