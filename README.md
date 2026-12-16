# Dungeon Code

A gritty, rustic dungeon-themed Python learning game inspired by CodeCombat. Players guide their `hero` through sequential dungeons using **sandboxed Python with built-in autocorrection**, learning **variables, operators, conditionals, loops, functions, and parameters**.

## Features

- **Dungeon Map Hub**: Sequential stone-and-torchlight map where each node displays its lesson (e.g., `Variables 1`, `Operators`, `Conditionals 1`) and unlocks only after clearing the previous level.
- **Concept Intro Popups**: Every level opens with a parchment scroll explaining the coding concept, Python syntax example, and objectives.
- **Python Autocorrection & Sandboxed Execution**:
  - Smart editor autocorrection (`src/python/autocorrect.js`) provides `hero.` autocomplete, auto-closing brackets/quotes, auto-indentation, and automatic fixes for common beginner mistakes (missing `:`, `else if` -> `elif`, lowercase `true`/`false`/`none`, `=` in conditions, camelCase `hero` methods).
  - Isolated execution (`src/python/worker.js` + `src/python/interpreter.js`) runs inside a Web Worker with no DOM/network/import access and strict step/timeout limits to catch infinite loops safely.
- **Modular Levels**: Each level lives as an independent file in `levels/` and registers in `levels/index.js`. See [levels/README.md](./levels/README.md) to add more levels.
- **Codebase Type Checking**: Configured with `tsconfig.json` (`checkJs: true, strict: true`) and `// @ts-check` JSDoc annotations across all modules.

## Running Locally

Because ES Modules and Web Workers require an HTTP origin, launch the included zero-dependency server:

- **Windows**: Double-click `play.bat` or run:
  ```powershell
  powershell -NoProfile -ExecutionPolicy Bypass -File .\serve.ps1 -Port 8080
  ```
- Or with Python / Node if installed:
  ```bash
  python -m http.server 8080
  ```

Then open `http://localhost:8080/` in your browser.

## Running Automated Engine & Level Tests

Start the local server and visit `http://localhost:8080/tests/python-engine.test.html` to run the full suite (type checker tests, sandbox security tests, and all 10 level solutions).

To verify codebase static types (with TypeScript installed):
```bash
npx tsc --noEmit
```
