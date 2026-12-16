# Config sync

## Features

Scans DeepSeek Harness configuration and plugins into a local snapshot repository, then plans, applies, verifies, rolls back and installs plugin dependencies. Optional Git sync pushes/pulls the snapshot repository.

Handled by default: profile config and dependencies (`package.json`, `pnpm-lock.yaml`, `cordis.yml`, `cordis.patch.yml`, `pnpm-workspace.yaml`), global prompts, `skills/`, `.agent-presets/`, `soul-md/`, plugin settings/data, and `link:` local source plugins (rewritten to portable relative links). Sessions, attachments, workspace files, workspace registry, databases and runtime binaries are excluded by default.

## Usage

1. Save the local snapshot repository directory `repoPath` in the Settings tab.
2. Capture the current configuration from the Snapshot tab.
3. Review the generated plan (unresolved conflicts or blockers are still saved, but prevent apply).
4. Apply the reviewed selection, inspect verification and `pnpm install` output; use the History tab to verify or roll back transactions. Force push and rollback require confirmation dialogs.

## Limitations

- Sessions, attachments, workspace files, databases and runtime binaries are not included; deletion plans are disabled.
- Writes use atomic temporary files, backups and a journal. Rollback refuses to overwrite externally modified files unless forced.
- Snapshots are written into a fresh generation directory and every data file is fsynced before the manifest atomically switches to it. The current and previous generations are kept; older data and legacy layouts are cleaned after publish. Directory fsync is best-effort on platforms/filesystems that do not support it.
- Terminal journal history is pruned to the latest 50 entries with their backup directories; active or malformed journals are kept.
- Root mappings stay local; snapshots contain only root ids and relative paths.
- After writing profile config and installing dependencies, reload or restart DSH.
