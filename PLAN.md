# Plan: Personal Quotes App

## Context

Build a small, browser-based quotes app for personal use on one laptop. The goal is to store quotes and their authors, read them back, and gradually add convenience features. The app will be plain HTML/CSS/JS with no build tools, no backend, and no accounts. Day-to-day persistence uses browser `localStorage`; JSON files are only for manual export/import/backup.

We will build it in layers: a usable v1 first, then layer on search/favorites, and finally tags, random quote, copy, and export/import. This keeps the project "just for fun" without turning into a long slog before anything works.

## Recommended approach

Create a flat, three-file project for v1: `index.html`, `styles.css`, and `app.js`. Keep all JavaScript in one file until v3, when it naturally grows large enough to split into focused modules.

Use a single `localStorage` key that holds a JSON object with a quotes array. Render the list from that state, and re-render after every add/edit/delete/favorite action. Use event delegation for edit/delete buttons on list items. Export creates a downloadable `.json` file via a temporary link; import reads a user-selected file through an `<input type="file">`, validates it, and replaces current state only with user confirmation.

## Files to create

| File | Purpose |
|------|---------|
| `index.html` | Page skeleton: form (quote text, author, hidden id), search box, quote list container, and v3-only areas (tags, random, export/import) stubbed or hidden until needed. |
| `styles.css` | Clean centered layout, readable typography, distinct cards for quotes, visible focus styles, and responsive tweaks. |
| `app.js` | All JavaScript for v1/v2: state management, CRUD, search, favorites, rendering, event binding, and localStorage access. Split into modules in v3 if it becomes unwieldy. |

Future v3 modules (created only when needed):
| `storage.js` | localStorage read/write + JSON export/import helpers. |
| `quotes.js` | Quote data operations: CRUD, search, favorite toggling, tag handling, random selection. |
| `ui.js` | Rendering and form/event wiring. |
| `utils.js` | ID generation, HTML escaping, debounce. |

## Key implementation details

- **Data model in `localStorage`**:
  ```js
  {
    version: 1,
    updatedAt: '2026-07-09T12:34:56.789Z',
    quotes: [
      {
        id: 'uuid-or-timestamp-string',
        text: 'The quote text.',
        author: 'Author Name',
        favorite: false,
        tags: [],
        createdAt: '2026-07-09T10:00:00.000Z',
        updatedAt: '2026-07-09T10:00:00.000Z'
      }
    ]
  }
  ```
  Single-key storage keeps backup/export simple and supports future migrations via the `version` field.

- **State helpers**: `loadState()` returns a default empty state if localStorage is missing or corrupt. `saveState(state)` serializes and writes to localStorage.

- **CRUD functions**: `addQuote(text, author)`, `updateQuote(id, changes)`, `deleteQuote(id)`. Edit mode re-uses the add form by populating it with the quote’s current text/author and storing the quote id in a hidden field.

- **Rendering**: `renderQuotes(quotes)` builds DOM cards from the current filtered list and attaches edit/delete/favorite buttons via event delegation. Escape user text before inserting into the DOM.

- **Search and favorites** (v2): `searchQuotes(query)` filters by text and author case-insensitively. `toggleFavorite(id)` flips a boolean and re-renders. Debounce the search input to avoid excessive re-renders.

- **Tags** (v3): Store tags as a trimmed, lower-cased array. Display tags as small badges. Provide a tag filter dropdown populated from unique existing tags.

- **Random quote** (v3): `getRandomQuote()` picks one quote from the collection and displays it in a dedicated area.

- **Copy to clipboard** (v3): `navigator.clipboard.writeText(...)` with a small feedback message. No fallback needed for modern browsers used locally.

- **Export/import** (v3):
  - Export: serialize state, create a `Blob`, trigger a download of `quotes-backup-YYYY-MM-DD.json`.
  - Import: read the selected file with `FileReader`, `JSON.parse`, validate that the parsed object has a `quotes` array, then confirm before overwriting current state. On bad input, show an inline error without corrupting existing data.

- **ID generation**: Use `crypto.randomUUID()` when available, otherwise fall back to `Date.now()` + random number. This avoids dependencies.

- **No build tooling**: Open `index.html` directly in a browser. If the app ever needs modules (ES modules or `import`/`export`), serve via a tiny local server; for now plain scripts loaded with `<script>` tags keep it simplest.

## Layered implementation order

### v1 — Core CRUD
1. Create `index.html` with a form and a quotes list container.
2. Add `styles.css` for basic layout.
3. Implement state loading/saving and add/edit/delete in `app.js`.
4. Render the quote list after each change.
5. Verify persistence across page refresh.

### v2 — Search and favorites
1. Add a search input to `index.html`.
2. Implement live search and favorite toggling.
3. Style favorite state (e.g., filled star) and empty/search-empty states.
4. Verify search filters correctly and favorites persist.

### v3 — Tags, random, copy, export/import
1. Add tag input and tag filter dropdown; display tag badges.
2. Add a random-quote button and display area.
3. Add copy-to-clipboard buttons on quotes.
4. Add export and import controls with validation and confirmation.
5. Refactor `app.js` into `storage.js`, `quotes.js`, `ui.js`, `utils.js`, and `app.js` if the single file becomes hard to read.
6. Final responsive and visual polish.

## Trade-offs

- **localStorage only**: 5–10 MB limit, no sync, no encryption. Perfectly fine for a laptop-only fun project, but not suitable for sensitive data or multiple devices.
- **Browser cannot silently write files**: Export requires a download dialog; import requires the user to pick a file. This is a security feature, not a bug.
- **Single file for v1–v2**: Simpler to understand and modify. We only split into modules if v3 makes the file unwieldy.
- **No framework**: Easier to open and run, but slightly more manual DOM work.
- **Manual quote entry**: No API integration, so quotes are only what the user adds.

## Verification

Open `index.html` in a browser (Chrome, Edge, Firefox recommended). Check the browser’s developer console (`F12`) for JavaScript errors after each layer.

**v1**
- [ ] Add a quote with author.
- [ ] Add a second quote.
- [ ] Edit an existing quote and confirm the list updates.
- [ ] Delete a quote.
- [ ] Refresh the page and confirm quotes survive.

**v2**
- [ ] Mark a quote as favorite; refresh and confirm it stays favorited.
- [ ] Type in the search box and confirm quotes filter by text and author.
- [ ] Clear the search and confirm the full list returns.

**v3**
- [ ] Add tags to a quote; confirm tags display and tag filter updates.
- [ ] Filter by tag and confirm only matching quotes appear.
- [ ] Click “Random Quote” and verify one quote displays.
- [ ] Click “Copy” and verify the quote text is on the clipboard.
- [ ] Export JSON, then import that same file back and confirm all data restores.
- [ ] Import malformed JSON and confirm the app shows an error without destroying existing quotes.
