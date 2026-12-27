"""sxiva plugins: optional jobs that run when sxiva opens a day's file.

Plugins are listed in ~/.sxiva/plugins.toml (kept out of this repo, since
what they point at is machine-specific), one [[plugin]] table each:

    [[plugin]]
    use = "git-pull"           # which plugin (see PLUGINS below)
    repo = "~/src/some-repo"   # the rest are that plugin's options

A plugin is a module with `on_start(options) -> str`. It runs in a worker
thread alongside the recalc and dashboard upload, so it must not print; it
returns its report, which sxiva prints once the upload is done. Raising
reports the error instead. Set SXIVA_NO_PLUGINS=1 to skip them all.
"""

import sys
import tomllib
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from . import git_pull

PLUGINS = {
    'git-pull': git_pull,
}

CONFIG_FILE = Path.home() / '.sxiva/plugins.toml'


def load_config(config_path=None):
    """The [[plugin]] tables from the config file; [] if there is none.

    A broken file is reported on stderr and treated as empty, so a typo in
    the config never stops sxiva from opening.
    """
    path = Path(config_path) if config_path else CONFIG_FILE
    try:
        with open(path, 'rb') as f:
            config = tomllib.load(f)
    except FileNotFoundError:
        return []
    except (OSError, tomllib.TOMLDecodeError) as e:
        print(f"✗ Plugins skipped: {path}: {e}", file=sys.stderr)
        return []
    entries = config.get('plugin', [])
    if not isinstance(entries, list):
        print(f"✗ Plugins skipped: {path}: use [[plugin]] tables", file=sys.stderr)
        return []
    return entries


class RunningPlugins:
    """Plugins started in the background; finish() waits and prints."""

    def __init__(self, entries):
        self._jobs = []  # (name, future or None, error)
        self._pool = ThreadPoolExecutor(max_workers=max(1, len(entries)))
        for entry in entries:
            name = entry.get('use') if isinstance(entry, dict) else None
            module = PLUGINS.get(name)
            if module is None:
                self._jobs.append((name, None, f"unknown plugin (known: {', '.join(PLUGINS)})"))
                continue
            options = {k: v for k, v in entry.items() if k != 'use'}
            self._jobs.append((name, self._pool.submit(module.on_start, options), None))

    def finish(self, out=None):
        """Wait for every plugin and print its report, in config order."""
        out = out or sys.stdout
        for name, future, error in self._jobs:
            if future is not None:
                try:
                    report = future.result()
                except Exception as e:  # a plugin bug must not stop sxiva
                    report, error = None, f"{type(e).__name__}: {e}"
            if error:
                print(f"✗ {name}: {error}", file=out)
            elif report:
                print(report, file=out)
        self._pool.shutdown()


def start_plugins(config_path=None):
    """Start every configured plugin; returns RunningPlugins (maybe empty)."""
    return RunningPlugins(load_config(config_path))
