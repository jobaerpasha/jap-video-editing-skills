# JAP Video Editing Skills

**JAP MonoGold** is a Codex skill for editing videos where someone speaks to the camera. It gives your footage a high-contrast black-and-white look and highlights key words with animated gold text.

You review the editing plan and preview frames before Codex makes the final video.

## How it works

1. **Plan** — Codex transcribes the speech on your computer and suggests where to add text, graphics, and transitions. You can ask for changes or approve the plan.
2. **Preview** — Codex shows you still frames from your own video so you can check the look and text placement. You approve the frames before editing continues.
3. **Make the video** — Codex applies the approved edits, checks the result, and exports the video at its original resolution, aspect ratio, and frame rate.

## Get started

You need your own video and Codex with access to local files and a terminal.

1. [Download the ZIP](https://github.com/jobaerpasha/jap-video-editing-skills/archive/refs/heads/main.zip) and extract it.
2. Open the `jap-monogold` folder in Codex. Keep all the files inside it together.
3. Copy the [installation prompt](jap-monogold/Install%20.txt) and paste it into Codex. Wait for Codex to confirm the skill is ready.

Setup uses Python 3.10 or newer, Node.js, FFmpeg, and FFprobe. The first setup downloads Whisper large-v3 for local transcription. For manual setup on Windows, macOS, or Linux, see the [installation guide](jap-monogold/SKILL.md#one-time-installation).

## Edit your first video

Attach your video in Codex or give it the file path. Then paste this prompt.

```text
Use $jap-monogold to edit this video.
Start with the editing plan and wait for my approval.
Show me preview frames before making the final video.
```

For more control, use the [detailed editing prompt](jap-monogold/Video%20Editing%20Prompt.txt). You can also read the [editing preferences](jap-monogold/references/preferences.md) to see how the skill chooses text, motion, and effects.
