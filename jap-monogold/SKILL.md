---
name: jap-monogold
description: Edit talking head videos in the JAP MonoGold style with high contrast monochrome footage and gold word reveals. Guide edits through three user-controlled stages, Plan, Frame and Video making. Analyze the footage and transcript, propose scene-specific treatments, then create still previews and produce the approved edit in separate stages. Use for JAP MonoGold requests or this three-stage editing workflow.
---

# JAP MonoGold

Read [the editing preferences](references/preferences.md) before planning. They guide all three stages and take precedence over example treatments. The current user brief takes priority.

Always follow **Plan -> Frame -> Video making** in order. Start each new video at Plan, even when the opening request asks for a finished edit. Present each stage's work before requesting permission for the next. A single instruction cannot skip both reviews.

Keep the current stage, source identity, latest plan version, frame version and user's decisions with the project, outside this reusable skill. Resume only from documented progress for that source. Never carry approvals or creative choices into a different video. If the user submits feedback, revise the current deliverable and present it again. If a revision changes an earlier decision, reopen the affected stage and refresh dependent work. Silence, file uploads and questions do not advance the stage. If the intended next step is unclear, ask.

## First use on another computer

Send the entire jap-monogold.zip. Extract it first and keep SKILL.md, agents, scripts, references, assets and text animation together. The ZIP contains the editing instructions, reference stills, TextMotion JavaScript, fonts and setup scripts. It excludes the model weights, private footage, previous project and a standalone video editor. The recipient supplies their own footage and a local agent such as Codex with access to files and a terminal.

For [Codex skill discovery](https://developers.openai.com/codex/skills/) put the extracted jap-monogold folder under .agents/skills in the working project or under ~/.agents/skills for the current user. On Windows the user location is %USERPROFILE%\.agents\skills\jap-monogold\SKILL.md. Avoid nesting the folder twice. Restart Codex if the skill is missing. Alternatively open the extracted folder and ask the agent to follow SKILL.md directly.

### What the agent should do first

Check the current machine before processing new footage. Resolve scripts relative to this SKILL.md. Run the verification command below. If setup is missing, install missing prerequisites when authorized, then run the setup command. Reuse working installations. Report any blocked download and the exact missing tool. Never copy the sender's absolute paths, cloud tokens or virtual environment. Setup does not approve Frame or Video making.

### One time installation

Open a terminal in the extracted folder containing SKILL.md. Use 64 bit Python with pip and venv. Python 3.12 is recommended. Install Node.js LTS for the bundled animation library and FFmpeg including ffprobe for media inspection and export. No npm install is needed. Skip commands for already installed tools.

**Windows PowerShell** with Windows Package Manager

```powershell
winget install --id Python.Python.3.12 --exact
winget install --id OpenJS.NodeJS.LTS --exact
winget install --id Gyan.FFmpeg --exact
```

Reopen PowerShell in the skill folder after installing. Run these commands. If py is unavailable use python instead.

```powershell
py -3.12 scripts/setup.py
py -3.12 scripts/setup.py --check
```

**macOS** with Homebrew

```sh
brew install python@3.12 node ffmpeg
python3.12 scripts/setup.py
python3.12 scripts/setup.py --check
```

**Ubuntu or Debian** with Python 3.10 or newer

```sh
sudo apt update
sudo apt install python3 python3-venv python3-pip nodejs ffmpeg
python3 scripts/setup.py
python3 scripts/setup.py --check
```

If a package manager is unavailable use the official [Python](https://www.python.org/downloads/), [Node.js](https://nodejs.org/en/download) and [FFmpeg](https://ffmpeg.org/download.html) downloads. Ensure python, node, ffmpeg and ffprobe are accessible from the terminal. Use your installed Python version for both setup commands.

### What setup downloads

[scripts/setup.py](scripts/setup.py) checks Node, TextMotion, FFmpeg and ffprobe. It creates a separate environment under ~/.jap-monogold/venv and uses pip to install faster-whisper 1.2.1, PyAV 18.1.0, NumPy, Pillow, headless OpenCV, resvg-py and their dependencies. It fetches [multilingual Whisper Large V3](https://huggingface.co/Systran/faster-whisper-large-v3) into the current user's Hugging Face cache if missing. The weights alone are about 3.1 GB. Allow extra space for packages, source media and exports. Keep the internet connected through first setup. The script prints the model path and checks that it loads on CPU. Wait for Ready for local transcription. Future checks use --check without downloading the model again.

No separate Whisper desktop app or paid transcription API is required. The default helper runs locally. NVIDIA acceleration is optional. See [Faster Whisper GPU requirements](https://github.com/SYSTRAN/faster-whisper#gpu) before enabling CUDA. If GPU libraries are unavailable use CPU int8 with the same model. For rendering without NVENC choose an available encoder such as libx264. Use the bundled fonts by file path under text animation/fonts. For Bangla choose an installed Bengali font with shaping support such as Noto Sans Bengali.

### First project

Use the environment interpreter below for transcription and editing scripts. Replace input.mp4 with the actual file path. Use en for English, bn for Bangla or omit the language to detect it. The optional output path writes UTF-8 JSON. Store results in the new project. Choose a fresh output filename for each run. If an audio decoding error mentions metadata_errors, rerun setup to restore the tested PyAV version.

Windows PowerShell

```powershell
& "$HOME\.jap-monogold\venv\Scripts\python.exe" scripts/transcribe.py "input.mp4" en "transcript.json"
```

macOS or Linux

```sh
"$HOME/.jap-monogold/venv/bin/python" scripts/transcribe.py "input.mp4" bn "transcript.json"
```

Or supply the footage to Codex and say

> Use $jap-monogold with this recording. Check the local setup and install missing dependencies. Start with the transcript and detailed plan. Wait for my approval before generating frames and again before making the video.

Keep credentials and downloads outside the shared ZIP. If setup fails, check available storage, internet access to PyPI and Hugging Face, Python version and PATH. Rerun setup without --check after fixing the issue. The skill guides the agent through building a new edit and does not require the old JAP project.


## 1. Plan

For local video and audio transcription, always use multilingual Whisper large-v3 via faster-whisper unless the user explicitly requests another model. Use task transcribe with word timestamps. For known Bangla use language bn, for English use en, otherwise detect language. If CUDA is unavailable retry the same model on CPU with int8. Never silently switch models. Run scripts/transcribe.py FILE [bn|en] [output.json] for local JSON output.

Inspect the whole recording, including audio, visuals, existing graphics, framing, gestures, cuts and pauses. Transcribe the speech with timestamps, using word-level timing where available. Read the complete transcript in context before choosing any treatment. Check names, numbers and uncertain passages against the audio. Flag gaps. If speech is inaccessible, request the missing audio or transcript before finalizing a speech-led plan. For a silent video, use visual action and timing.

Identify the audience, purpose, tone, narrative beats and delivery constraints. Preserve the speaker's meaning and qualifications. Preserve native aspect ratio, resolution and cadence. Map verified cuts and every spoken phrase. Default to high contrast monochrome for reference-style talking heads. Keep the framing stable between cuts. Propose an effect only when it clarifies the message, guides attention or supports the mood. Never impose the example's script, fonts, palette, music, B-roll, sequence, duration, aspect ratio or animation count.

Deliver a timestamped transcript and a detailed plan covering the full timeline. Include a concise creative rationale and a row per beat using these fields as applicable.

| ID | Source and proposed edit times | Exact spoken cue or action | Purpose | Visual and copy | Placement and framing | Motion start, hold, end | Audio and transition | Assets and reason |
|---|---|---|---|---|---|---|---|---|

Specify unchanged sections, proposed trims, text spans, animation triggers and which stills will demonstrate the composition. Distinguish intended changes from source observations. Ask about missing B-roll only for relevant beats. During Plan, inspect existing frames for analysis only. Do not generate preview art, source stock, edit the timeline or render media.

**Stop after presenting the plan.** Ask whether the user wants revisions or wants to proceed to Frame. Wait for a clear go-ahead for that plan.

## 2. Frame

After the user authorizes Frame, create static preview images from the approved plan and actual footage. Use the intended output proportions. Show each distinct composition and any important intermediate or final states needed to judge a reveal. Use representative source stills for unchanged scenes. Label previews outside the artwork with beat ID, timestamp and intended motion. Mark placeholders and substitutions. Supply a contact sheet or individual stills that the user can inspect.

Place large mixed-font text at eye level opposite the speaker. Use consistent visible line gaps, no display punctuation and no bottom subtitle strip. Check copy, contrast, reading order, subject clearance and cropping. Keep assets editable. No animated preview, video generation, timeline assembly or video export at this stage.

**Stop after presenting the frames.** Ask whether the user wants frame revisions or wants to proceed to Video making. Wait for a separate clear instruction to make the video from these frames.

## 3. Video making

Only after the user has reviewed the frames and authorized video production, assemble the approved edit. Sync motion to the actual voice and action. Apply only agreed cuts, effects, grade and sound. Resolve significant changes through the affected review stage before rendering. Preserve originals.

Animate word by word using [TextMotion](text%20animation/Text-Animations.js) with selected gold to white reveals. Verify all spoken cues against the rendered timeline.

Watch the full export muted and with sound. Compare the relevant moments to approved stills. Check text readability, transitions, audio sync, peaks, duration, framing and output settings. Deliver the finished video, editable project and cue sheet where supported. Report missing items or unverified results.

## Optional reference library

Consult only what serves the current plan. These older examples illustrate options. Follow the editing preferences for typography, timing and output. The stage rules above apply throughout.

- [Source edit map](references/edit-map.md) and [overview](assets/overview.jpg)
- [Design and audio recipes](references/design.md)
- [Motion and layout examples](references/motion.md)
- [B-roll options](references/b-roll.md)

Numbered PNGs show the original example at frame number divided by 30 seconds. Use them for comparison only.


