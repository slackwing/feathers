"""git-pull plugin: fast-forward a repo and report the diffstat.

Options:
    repo   path to the checkout (required; ~ is expanded)
    label  name shown in the report (default: the directory name)

The pull is --ff-only and never prompts (no password or passphrase
prompts, ssh BatchMode), so a dirty tree, a diverged branch or being
offline just reports git's message and leaves the repo as it was.
"""

import os
import shutil
import subprocess
import sys
from pathlib import Path

TIMEOUT_SECONDS = 30


def _git(repo, *args, env=None):
    return subprocess.run(
        ['git', '-C', str(repo), *args],
        capture_output=True, text=True, env=env, timeout=TIMEOUT_SECONDS,
    )


def _no_prompt_env():
    env = dict(os.environ)
    env['GIT_TERMINAL_PROMPT'] = '0'
    # Leave a custom ssh setup alone; otherwise fail fast instead of asking.
    if 'GIT_SSH_COMMAND' not in env and 'GIT_SSH' not in env:
        env['GIT_SSH_COMMAND'] = 'ssh -o BatchMode=yes -o ConnectTimeout=10'
    return env


def _indent(text):
    return '\n'.join(f"  {line}" for line in text.strip().splitlines())


def on_start(options):
    if 'repo' not in options:
        raise ValueError("git-pull needs a repo option")
    repo = Path(options['repo']).expanduser()
    label = options.get('label') or repo.name

    head = _git(repo, 'rev-parse', 'HEAD')
    if head.returncode != 0:
        return f"✗ {label}: not a git repo ({repo})"
    before = head.stdout.strip()

    try:
        pull = _git(repo, 'pull', '--ff-only', '--quiet', env=_no_prompt_env())
    except subprocess.TimeoutExpired:
        return f"✗ {label}: pull timed out after {TIMEOUT_SECONDS}s"
    if pull.returncode != 0:
        return f"✗ {label}: pull failed\n{_indent(pull.stderr or pull.stdout)}"

    after = _git(repo, 'rev-parse', 'HEAD').stdout.strip()
    if after == before:
        return f"✓ {label}: up to date"

    width = shutil.get_terminal_size().columns
    color = 'always' if sys.stdout.isatty() else 'never'
    stat = _git(repo, 'diff', f'--stat={width}', f'--color={color}', before, after)
    return f"✓ {label}: pulled {before[:7]}..{after[:7]}\n{stat.stdout.rstrip()}"
