# PDF Filler

Visual editor + API for filling PDF forms. Build field layouts interactively, export/import configs, bind data, generate filled PDFs.

## Features

- **Visual Editor** — drag-and-drop field positioning on PDF pages, live preview
- **Field Types** — text, character boxes, checkboxes with configurable fonts, sizes, spacing
- **Config Export/Import** — save field layouts as JSON, reuse across PDFs
- **Data Binding** — apply field values from data files, boolean encoding for checkboxes
- **Programmatic API** — fill PDFs via `window.pdfFiller.fill()` or postMessage
- **Filler Mode** — hide editor UI for form-filling-only workflows
- **Theme Support** — auto/light/dark toggle with localStorage persistence
- **Zoom & Navigation** — multi-page support with zoom controls

## Quick Start

1. Open `index.html` in browser
2. Upload a PDF
3. Click **+ Add** to create fields, drag to position
4. Edit properties in sidebar (text, coordinates, font size, bold, etc.)
5. Click **Generate PDF** to download filled version

## Configuration

Export field layout:
```
Click "Export config" → opens `config.json`
```

Import config and data:
```
Upload JSON:
  config.json — {fields: [{id, type, x, y, ...}]}
  data.json — {id: value, ...}
```

## API

Programmatic filling via iframe or postMessage:

```javascript
// Global API
const pdf = await window.pdfFiller.fill(templateBytes, config, data);

// PostMessage
iframe.contentWindow.postMessage({
  type: "pdfFiller.fill",
  template: Uint8Array,
  config: {fields: [...]},
  data: {name: "...", ...}
}, "*");
```

## Development

Tests:
```bash
node --test tests/
```

Stack: Vanilla JS, PDF.js (rendering), PDF-Lib (generation), Pico CSS (styling).

## Repository

https://github.com/jeanbottein/pdf-filler
