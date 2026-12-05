# Galaxy theme for the Claude desktop app

A Claude Code mod that dresses the Claude desktop app in deep space:

- a night-violet dark palette
- a spiral galaxy behind the chat that turns slowly, with twinkling stars, drifting nebulae and the occasional meteor
- glassy message cards that keep text readable over the scene
- quiet space ambience and soft bell cues, which play once you press the speaker in the session's title bar

The look is dark only: while it's on, the app draws dark even if it's set to light. It applies across the app once a session that loads it starts.

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install galaxy-theme --marketplace caa-98/claude-galaxy-theme
```

Answer `y` to add the marketplace, then press Enter to pick the user scope.

From a shell:

```
claude plugin install galaxy-theme --marketplace caa-98/claude-galaxy-theme
```

In the desktop app, where `/plugin` doesn't run: click **+** next to the prompt box, then **Plugins**, **Add marketplace** with `caa-98/claude-galaxy-theme`, then **Add plugin**.

Then open a new session in the desktop app's Code tab. A user-scope install from a terminal also loads in the desktop app's local sessions.

## Where it draws

- **Desktop app:** the full look. Built and tested on Claude Code 2.1.337 (December 2026) on Windows.
- **Mobile app:** looks draw there too; not tried with this mod.
- **Terminal and VS Code:** they draw no themes, so the mod does nothing there.

If a Claude Code build doesn't know theme sounds or styles, the mod steps down and sets the look without them. You still get the colors and the galaxy.

## Remove it

```
claude plugin uninstall galaxy-theme
```

## Run it from a folder (for changes)

Clone the repo, then start a session with the folder loaded:

```
claude --plugin-dir <path-to>/claude-galaxy-theme
```

To have every new desktop app session load the folder, set `CLAUDE_CODE_PLUGIN_DIRS` to its path in the `env` block of `~/.claude/settings.json`.

Check a change with `claude plugin validate <folder>` and `claude plugin test <folder>`. The engine refuses a sound cue that renders more than 32 seconds of audio (notes × (release + reverb tail)), and a refused sound drops the look to its no-sound version, so run the tests after any sound edit.

## Files

- `hooks/register.tsx`: sets the look when a session starts, and draws the galaxy as the backdrop.
- `hooks/look.ts`: the palette, the galaxy scene (SVG), styles and sounds.
- `hooks/make-colors.js` and `make-colors.d.ts`: copied unchanged from Claude Code's plugin-authoring kit, which tells mod authors to ship them with their mods. The MIT license covers the rest of this repo, not these two files.
- `tests/galaxy.test.tsx`: tests for `claude plugin test`.

## License

MIT, see `LICENSE`.
