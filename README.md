# JAP Video Editing Skills

A growing collection of reusable instructions that help AI agents edit videos. Choose a skill for the style or task you need, then use it across projects.

You can use these skills with **Codex, Claude Code, OpenCode, Antigravity**, or any other agentic CLI that can read local files and run terminal commands.

## Available skills

| Skill | Best for | Style |
| --- | --- | --- |
| [JAP MonoGold](jap-monogold/) | Videos where someone speaks to the camera | Black-and-white footage with animated gold text |

## Get started

1. [Download the collection](https://github.com/jobaerpasha/jap-video-editing-skills/archive/refs/heads/main.zip) and extract the ZIP file.
2. Open your chosen skill’s folder in your agent, or start the agent from that folder in a terminal.
3. Ask the agent to read `SKILL.md` and follow the setup instructions. Each skill may need different tools.
4. Attach your video or give the agent its local file path. Describe the edit you want.

If your agent doesn’t find the skill automatically, give it the full path to `SKILL.md`.

## Example using JAP MonoGold

Open the `jap-monogold` folder and send this prompt to your agent.

```text
Read SKILL.md and follow the setup instructions for JAP MonoGold.
Check which tools are already installed and tell me when the skill is ready.
```

Once setup is complete, share your video and try this prompt.

```text
Follow SKILL.md to edit this video in the JAP MonoGold style.
Show me the editing plan and wait for my approval.
Then show me preview frames and wait for my approval before making the final video.
```

See the [MonoGold setup guide](jap-monogold/SKILL.md#one-time-installation) for manual installation instructions.
