#!/usr/bin/env python3
"""Tests for sxiva plugins (tools/sxiva/plugins), against throwaway local repos."""

import io
import os
import subprocess
import sys
import tempfile
from contextlib import redirect_stderr
from pathlib import Path

repo_root = Path(__file__).parent.parent
sys.path.insert(0, str(repo_root))

from tools.sxiva.plugins import load_config, start_plugins, PLUGINS  # noqa: E402
from tools.sxiva.plugins import git_pull  # noqa: E402

GIT_ENV = {
    **os.environ,
    'GIT_AUTHOR_NAME': 'test', 'GIT_AUTHOR_EMAIL': 'test@example.com',
    'GIT_COMMITTER_NAME': 'test', 'GIT_COMMITTER_EMAIL': 'test@example.com',
    'GIT_CONFIG_GLOBAL': '/dev/null',
}


def git(cwd, *args):
    subprocess.run(['git', '-c', 'commit.gpgsign=false', *args], cwd=cwd,
                   env=GIT_ENV, check=True, capture_output=True)


def make_repos(tmp):
    """origin (bare), mine (the checkout the plugin pulls), theirs (pushes)."""
    origin, mine, theirs = tmp / 'origin.git', tmp / 'mine', tmp / 'theirs'
    git(tmp, 'init', '--bare', '-b', 'main', str(origin))
    git(tmp, 'clone', str(origin), str(theirs))
    (theirs / 'book.txt').write_text('one\n')
    git(theirs, 'add', '.')
    git(theirs, 'commit', '-m', 'first')
    git(theirs, 'push', 'origin', 'main')
    git(tmp, 'clone', str(origin), str(mine))
    return mine, theirs


def push_change(theirs):
    (theirs / 'book.txt').write_text('one\ntwo\nthree\n')
    git(theirs, 'commit', '-am', 'more')
    git(theirs, 'push', 'origin', 'main')


def head(repo):
    return subprocess.run(['git', 'rev-parse', 'HEAD'], cwd=repo,
                          capture_output=True, text=True).stdout.strip()


def test_git_pull():
    with tempfile.TemporaryDirectory() as d:
        mine, theirs = make_repos(Path(d))

        report = git_pull.on_start({'repo': str(mine)})
        assert report == '✓ mine: up to date', report

        push_change(theirs)
        report = git_pull.on_start({'repo': str(mine), 'label': 'book'})
        lines = report.splitlines()
        assert lines[0].startswith('✓ book: pulled '), report
        assert 'book.txt' in lines[1] and '2 +' in lines[1], report
        assert lines[2].strip() == '1 file changed, 2 insertions(+)', report
        assert '\x1b[' not in report, 'no color when stdout is not a tty'
        assert head(mine) == head(theirs)

        # A local edit that the incoming change would clobber: git refuses,
        # the plugin reports why, and the checkout stays where it was.
        (theirs / 'book.txt').write_text('changed upstream\n')
        git(theirs, 'commit', '-am', 'upstream')
        git(theirs, 'push', 'origin', 'main')
        (mine / 'book.txt').write_text('changed here\n')
        before = head(mine)
        report = git_pull.on_start({'repo': str(mine)})
        assert report.startswith('✗ mine: pull failed\n  '), report
        assert 'book.txt' in report, report
        assert head(mine) == before
        assert (mine / 'book.txt').read_text() == 'changed here\n'

        report = git_pull.on_start({'repo': str(Path(d) / 'nope')})
        assert report.startswith('✗ nope: not a git repo'), report
    print('✓ git-pull: up to date, pulled + diffstat, refused pull, not a repo')


def test_config():
    with tempfile.TemporaryDirectory() as d:
        d = Path(d)
        assert load_config(d / 'missing.toml') == []

        bad = d / 'bad.toml'
        bad.write_text('[[plugin]\n')
        err = io.StringIO()
        with redirect_stderr(err):
            assert load_config(bad) == []
        assert 'Plugins skipped' in err.getvalue(), err.getvalue()

        flat = d / 'flat.toml'
        flat.write_text('plugin = "git-pull"\n')
        with redirect_stderr(io.StringIO()):
            assert load_config(flat) == []
    print('✓ config: missing, unparseable and malformed files mean no plugins')


def test_running_plugins():
    """Reports print in config order; bad entries and crashes never raise."""
    class Boom:
        @staticmethod
        def on_start(options):
            raise RuntimeError('kaboom')

    PLUGINS['boom'] = Boom
    try:
        with tempfile.TemporaryDirectory() as d:
            mine, theirs = make_repos(Path(d))
            push_change(theirs)
            config = Path(d) / 'plugins.toml'
            config.write_text(
                '[[plugin]]\nuse = "nope"\n\n'
                '[[plugin]]\nuse = "boom"\n\n'
                f'[[plugin]]\nuse = "git-pull"\nrepo = "{mine}"\n'
            )
            out = io.StringIO()
            start_plugins(config).finish(out)
            lines = out.getvalue().splitlines()
            assert lines[0].startswith('✗ nope: unknown plugin (known: git-pull'), lines
            assert lines[1] == '✗ boom: RuntimeError: kaboom', lines
            assert lines[2].startswith('✓ mine: pulled '), lines
            assert head(mine) == head(theirs)

            out = io.StringIO()
            start_plugins(Path(d) / 'missing.toml').finish(out)
            assert out.getvalue() == ''
    finally:
        del PLUGINS['boom']
    print('✓ runner: config order, unknown plugin, crashing plugin, no config')


def main():
    test_git_pull()
    test_config()
    test_running_plugins()
    print('\n✓ ALL PLUGIN TESTS PASS!')
    return 0


if __name__ == '__main__':
    sys.exit(main())
