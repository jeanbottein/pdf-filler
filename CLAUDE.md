# PDF Filler

Visual editor + programmatic API for filling PDF forms. Build field layouts interactively, export configs, apply data, generate filled PDFs.

## Structure

**Frontend** (`assets/js/`)
- `app.js` — main state, event wiring, page navigation
- `field-model.js` — field schema, normalization, validation, data binding
- `pdf-generate.js` — PDF writing pipeline (embed fonts → draw fields)
- `pdf-view.js` — PDF.js rendering, viewport/zoom management
- `editor-ui.js` — DOM builder, field overlays, drag positioning, properties panel
- `storage.js` — localStorage persistence, debounce
- `io.js` — file I/O, blob downloads
- `api.js` — message bridge (postMessage) + global API (`window.pdfFiller`)
- `theme.js` — dark/light/auto toggle

**Tests** (`tests/`)
- `field-model.test.js` — schema, parsing, validation (unit)
- `pipeline.integ.test.js` — parse → apply → generate (integration)
- `storage.test.js`, `theme.test.js` — utility modules

## Code Style

Clean Code + Functional:
- Flat logic, guard clauses, no nesting
- Pipelines: map → filter → reduce
- CQS: write state OR return value, never both (exceptions: UI handlers)
- Tiny funcs < 5–10 lines, split on "and"
- Names = intent, no obvious comments
- TDD: unit tests first, then integration

## Known Issues

- `api.js:53` — message handler accepts any origin; add allowlist if embedded in untrusted contexts
- `field-model.js:67` — `validateField()` exported but unused; wire into `parseConfig()` or remove
- Drag state uses module-level `let`; functional closure preferred but not critical

## Testing

```bash
node --test tests/
```

Pyramid: unit (field-model) > integration (pipeline) > feature (manual).

## Development

State mutation OK for this SPA (app.js, drag state). Avoid side effects outside event handlers. Render is idempotent; call liberally.
