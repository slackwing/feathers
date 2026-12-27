# SXIVA Changelog

## [Unreleased]

### Added (2026-12-27)

#### Plugins
- `sxiva` runs the plugins listed in `~/.sxiva/plugins.toml` alongside the dashboard upload when it opens a day, and prints their reports after the upload's
- First plugin, `git-pull`: fast-forwards a repo and prints the diffstat (or git's error); never prompts, 30s timeout
- `SXIVA_NO_PLUGINS=1` skips them; a broken config or crashing plugin is reported and never stops sxiva
- Test: `tests/test_plugins.py`

### Fixed (2026-12-08)

#### Open continuation chains are now an error, not a silent drop
- A block ending in `+` that is followed by a new block (`HH:MM -`), a rest block, `;;;` or a focus declaration now gets `[ERROR] continuation not closed - next line must start with HH:MM + (or end this block with --- HH:MM)` on the `+` line
- Previously the whole open chain was skipped: no points, and its blicks were missing from `{summary}` (so from the dashboard too). Found via a `[nflx]` day summing to 00:04; a scan showed 23 such chains in 22 files over a year, about nine hours
- A chain still open at the end of the timesheet (day in progress) is unchanged: no error
- Test: `examples/error-continuation-not-closed.sxiva`

### Added (2026-07-23)

#### Automatic Backfill of Missed Days
- `sxiva` (and `-d`/`-y`/`-t`) now creates a file for every missed day between the last existing file and the target date, in sequence
- Each backfilled day preserves the notes section from the previous day, so notes always chain forward across skipped days
- No more manually creating skipped days and running `--preserve` by hand
- No backfill occurs when no earlier dated file exists (e.g., fresh data directory)
- Tests: `tests/test_cli.sh` Tests 11-12

### Added (2025-11-28)

#### End Marker Feature
- Added `===` end marker to grammar - marks end of timesheet
- Everything after `===` is ignored by parser and calculator
- Content after `===` preserved exactly as-is during recalculation
- Syntax highlighting stops after `===`
- Use case: Add notes, TODOs, links without syntax errors
- Test: `examples/end-marker.sxiva`

#### Neovim Command Integration (Phase 5B)
- Added `:SxivaRecalculate` command
- Automatically calls Python CLI calculator with `--fix` flag
- Reloads buffer after recalculation
- Shows notifications for progress and completion
- Added documentation with example workflow and keyboard shortcut
- Updated `editor/nvim/lua/sxiva/init.lua` with async job runner

#### Code Quality Improvements
- Completed comprehensive 4-pass code review:
  - **Pass 1**: Verified all logic documented in SPECS.md (5 fixes)
  - **Pass 2**: Analyzed rule consistency (no changes needed)
  - **Pass 3**: Code elegance refactoring (6 improvements)
  - **Pass 4**: Architectural review (2 DRY fixes)
- All 30 tests pass ✓

#### Refactoring
- Extracted magic numbers to class constants (`STANDARD_BOUNDARIES`, `START_BOUNDARIES`)
- Created `convert_blick_notation_to_minutes()` helper (eliminates 3 duplications)
- Created `build_points_notation()` helper (eliminates duplication)
- Removed redundant `import re` in calculator
- Simplified `continuation_marker` in grammar

#### Documentation
- Added end marker documentation to SPECS.md
- Updated NEOVIM_INSTALL.md with `:SxivaRecalculate` usage
- Removed obsolete files: ANALYSIS.md, CODE_REVIEW_SUMMARY.md, INSTRUCTIONS.md
- Updated PLAN.md status

## [0.1.0] - 2025-11-27

### Added

#### Phase 1: Tree-sitter Grammar
- Complete Tree-sitter grammar for SXIVA language
- Support for all block types (standard, start, x-blocks, continuations)
- Focus declarations, rest blocks, break markers
- Point notation parsing
- 29 comprehensive test examples

#### Phase 2: Neovim Integration
- Tree-sitter syntax highlighting
- Custom color scheme (times=red, categories=green, points=cyan)
- Filetype detection for `.sxiva` files
- Query files for semantic highlighting
- Parser installation in Neovim

#### Phase 5A: Python CLI Calculator
- Complete point calculation engine (`tools/sxiva/calculator.py`)
- Base points, focus points, accumulation points
- Continuation chain support with imagined end times
- Break and rest block handling
- Time offset preservation
- Comprehensive validation:
  - Time format validation
  - Boundary validation
  - Block duration validation
  - x-block marking requirements
  - Start block sequencing
- CLI commands:
  - `sxiva calculate <file>` - Check for errors
  - `sxiva calculate <file> --fix` - Fix all points
- Test suite with 29 examples
- All tests passing ✓

### Documentation
- Complete language specification (SPECS.md)
- Implementation plan (PLAN.md)
- Neovim installation guide (NEOVIM_INSTALL.md)
- AI assistant development guide (CLAUDE.md)
- Main README with project overview
