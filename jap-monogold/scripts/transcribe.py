"""Local word-level transcription. Usage: python transcribe.py FILE [bn|en] [output.json]"""
from faster_whisper import WhisperModel
import json, sys
from pathlib import Path

def run(device):
    m = WhisperModel("large-v3", device=device, compute_type="int8_float16" if device=="cuda" else "int8", local_files_only=True)
    segments, info = m.transcribe(sys.argv[1], language=sys.argv[2] if len(sys.argv)>2 else None, task="transcribe",word_timestamps=True)
    return dict(model="large-v3",device=device,language=info.language,segments=[dict(start=s.start,end=s.end,text=s.text,words=[dict(start=w.start,end=w.end,text=w.word) for w in s.words or []]) for s in segments])

if __name__=="__main__":
    try:
        data=run("cuda")
    except (RuntimeError,ValueError) as error:
        print(error,file=sys.stderr)
        data=run("cpu")
    payload=json.dumps(data,ensure_ascii=False,indent=2).encode("utf-8")
    if len(sys.argv)>3:
        with Path(sys.argv[3]).open("xb") as output:
            output.write(payload)
    else:
        sys.stdout.buffer.write(payload)
