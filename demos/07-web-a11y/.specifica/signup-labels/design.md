# Design — signup email has a label

## Key Decisions

1. Explicit `<label for>` over wrapping or `aria-label`: visible to sighted users too, and the strictest association the check accepts.
2. The check is axe-core's `label` rule over jsdom, committed as `check.mjs`: any check can be the loop's evidence, and this one is a real accessibility checker rather than the engine.

## Components

- `src/signup.html` — the page.
- `check.mjs` + `package.json` — the check and its pinned dependencies.
