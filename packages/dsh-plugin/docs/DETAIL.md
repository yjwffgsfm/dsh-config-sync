# Config sync

## Features

Scans DeepSeek Harness configuration and plugins into a local snapshot repository, then plans, applies, verifies and installs plugin dependencies on the target machine.

Handled by default:

- Profile config and dependencies: `package.json`, `pnpm-lock.yaml`, `cordis.yml`, `cordis.patch.yml`, `pnpm-workspace.yaml`.
- Global prompts: `AGENTS.md`, `prompt-inject.md`.
- `skills/`, `.agent-presets/`, `soul-md/`.
- Plugin settings/data directories and `link:` local source plugins (rewritten to portable relative links and stored in the snapshot).
- Sessions, attachments, workspace files, workspace registry, databases and runtime binaries are excluded by default.

## Usage

1. In plugin settings, fill in the local snapshot repository directory `repoPath`.
2. On the panel, capture the local config to create a new snapshot.
3. Review the plan and confirm additions, updates and conflicts.
4. Apply the reviewed plan; inspect verification and `pnpm install` results, and roll back when needed.

## Limitations

- Sessions, attachments, workspace files and database/runtime binaries are not included.
- A plan with conflicts or blockers is not written.
- Writes use same-directory temporary files, backups and a transaction journal; rollback refuses to overwrite externally modified files unless explicitly forced.
- Local root mappings stay on this machine; snapshots contain only root ids and relative paths.
- After writing Profile config and installing dependencies, reload or restart DSH to load the new plugins.
