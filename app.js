/*
 * Quots — Personal Quotes App
 * A small, no-build HTML/CSS/JS app that stores quotes in browser localStorage.
 */

// --- Constants ---
const STORAGE_KEY = 'quots_app_v1';
const FORM = document.getElementById('quote-form');
const TEXT_INPUT = document.getElementById('quote-text');
const AUTHOR_INPUT = document.getElementById('quote-author');
const TAGS_INPUT = document.getElementById('quote-tags');
const ID_INPUT = document.getElementById('quote-id');
const SAVE_BTN = document.getElementById('save-btn');
const CANCEL_BTN = document.getElementById('cancel-btn');
const SEARCH_INPUT = document.getElementById('search-input');
const TAG_FILTER = document.getElementById('tag-filter');
const RANDOM_BTN = document.getElementById('random-btn');
const EXPORT_BTN = document.getElementById('export-btn');
const IMPORT_INPUT = document.getElementById('import-input');
const RANDOM_SECTION = document.getElementById('random-section');
const RANDOM_QUOTE = document.getElementById('random-quote');
const QUOTES_LIST = document.getElementById('quotes-list');
const QUOTE_COUNT = document.getElementById('quote-count');
const STATUS_MESSAGE = document.getElementById('status-message');

let state = loadState();
let searchQuery = '';
let selectedTag = '';

// --- State helpers ---

function getDefaultState() {
  return { version: 1, updatedAt: new Date().toISOString(), quotes: [] };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultState();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.quotes)) return getDefaultState();
    return parsed;
  } catch {
    return getDefaultState();
  }
}

function saveState() {
  state.updatedAt = new Date().toISOString();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  updateCount();
  renderTagFilter();
}

// --- Quote operations ---

function generateId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.floor(Math.random() * 1_000_000)}`;
}

function parseTags(tagString) {
  if (!tagString || !tagString.trim()) return [];
  return tagString
    .split(',')
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
}

function addQuote(text, author, tagString) {
  const now = new Date().toISOString();
  const quote = {
    id: generateId(),
    text: text.trim(),
    author: author.trim(),
    favorite: false,
    tags: parseTags(tagString),
    createdAt: now,
    updatedAt: now,
  };
  state.quotes.unshift(quote);
  saveState();
}

function updateQuote(id, text, author, tagString) {
  const quote = state.quotes.find((q) => q.id === id);
  if (!quote) return;
  quote.text = text.trim();
  quote.author = author.trim();
  quote.tags = parseTags(tagString);
  quote.updatedAt = new Date().toISOString();
  saveState();
}

function deleteQuote(id) {
  state.quotes = state.quotes.filter((q) => q.id !== id);
  saveState();
}

function toggleFavorite(id) {
  const quote = state.quotes.find((q) => q.id === id);
  if (quote) {
    quote.favorite = !quote.favorite;
    quote.updatedAt = new Date().toISOString();
    saveState();
  }
}

// --- Filtering and random ---

function getFilteredQuotes() {
  const query = searchQuery.trim().toLowerCase();
  return state.quotes.filter((q) => {
    const matchesSearch =
      !query ||
      q.text.toLowerCase().includes(query) ||
      q.author.toLowerCase().includes(query) ||
      q.tags.some((t) => t.includes(query));
    const matchesTag = !selectedTag || q.tags.includes(selectedTag);
    return matchesSearch && matchesTag;
  });
}

function getAllTags() {
  const tags = new Set();
  state.quotes.forEach((q) => q.tags.forEach((t) => tags.add(t)));
  return Array.from(tags).sort();
}

function getRandomQuote() {
  if (state.quotes.length === 0) return null;
  const index = Math.floor(Math.random() * state.quotes.length);
  return state.quotes[index];
}

// --- Rendering ---

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function formatDate(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleString();
}

function renderTags(tags) {
  if (!tags.length) return '';
  return `<div class="quote-tags">${tags
    .map((t) => `<span class="tag">${escapeHtml(t)}</span>`)
    .join('')}</div>`;
}

function renderQuoteCard(quote) {
  const favoriteClass = quote.favorite ? 'favorite' : '';
  const favoriteActiveClass = quote.favorite ? 'active' : '';
  return `
    <article class="quote-card ${favoriteClass}" data-id="${quote.id}">
      <p class="quote-text">${escapeHtml(quote.text)}</p>
      <div class="quote-meta">
        <span class="quote-author">${escapeHtml(quote.author || 'Unknown')}</span>
        ${renderTags(quote.tags)}
      </div>
      <div class="quote-actions">
        <button type="button" class="favorite-btn ${favoriteActiveClass}" data-action="favorite" aria-label="${quote.favorite ? 'Unfavorite' : 'Favorite'}">★</button>
        <button type="button" class="copy-btn secondary" data-action="copy" aria-label="Copy quote">Copy</button>
        <button type="button" class="edit-btn" data-action="edit" aria-label="Edit quote">Edit</button>
        <button type="button" class="delete-btn" data-action="delete" aria-label="Delete quote">Delete</button>
      </div>
    </article>
  `;
}

function renderQuotes() {
  const filtered = getFilteredQuotes();

  if (filtered.length === 0) {
    const hasQuotes = state.quotes.length > 0;
    QUOTES_LIST.innerHTML = `
      <div class="empty-state">
        ${hasQuotes ? 'No quotes match your search.' : 'No quotes yet. Add one above.'}
      </div>
    `;
  } else {
    QUOTES_LIST.innerHTML = filtered.map(renderQuoteCard).join('');
  }

  updateCount();
}

function updateCount() {
  const visible = getFilteredQuotes().length;
  const total = state.quotes.length;
  if (visible === total) {
    QUOTE_COUNT.textContent = `${total} ${total === 1 ? 'quote' : 'quotes'}`;
  } else {
    QUOTE_COUNT.textContent = `${visible} of ${total} quotes`;
  }
}

function renderTagFilter() {
  const tags = getAllTags();
  const currentSelection = TAG_FILTER.value;

  let html = '<option value="">All tags</option>';
  tags.forEach((tag) => {
    html += `<option value="${escapeHtml(tag)}">${escapeHtml(tag)}</option>`;
  });
  TAG_FILTER.innerHTML = html;

  if (tags.includes(currentSelection)) {
    TAG_FILTER.value = currentSelection;
  } else {
    selectedTag = '';
  }
}

// --- Form handling ---

function resetForm() {
  FORM.reset();
  ID_INPUT.value = '';
  TEXT_INPUT.value = '';
  AUTHOR_INPUT.value = '';
  TAGS_INPUT.value = '';
  SAVE_BTN.textContent = 'Save quote';
  CANCEL_BTN.classList.add('hidden');
  RANDOM_SECTION.hidden = true;
}

function fillFormForEdit(quote) {
  ID_INPUT.value = quote.id;
  TEXT_INPUT.value = quote.text;
  AUTHOR_INPUT.value = quote.author;
  TAGS_INPUT.value = quote.tags.join(', ');
  SAVE_BTN.textContent = 'Update quote';
  CANCEL_BTN.classList.remove('hidden');
  TEXT_INPUT.focus();
  RANDOM_SECTION.hidden = true;
}

function handleFormSubmit(event) {
  event.preventDefault();
  const text = TEXT_INPUT.value;
  const author = AUTHOR_INPUT.value;
  const tags = TAGS_INPUT.value;
  const id = ID_INPUT.value;

  if (!text.trim()) {
    showStatus('Quote text is required.', 'error');
    return;
  }

  if (id) {
    updateQuote(id, text, author, tags);
    showStatus('Quote updated.', 'success');
  } else {
    addQuote(text, author, tags);
    showStatus('Quote saved.', 'success');
  }

  resetForm();
  renderQuotes();
}

// --- Event actions ---

function editQuote(id) {
  const quote = state.quotes.find((q) => q.id === id);
  if (quote) fillFormForEdit(quote);
}

async function copyQuote(id) {
  const quote = state.quotes.find((q) => q.id === id);
  if (!quote) return;
  const text = quote.text + (quote.author ? `\n— ${quote.author}` : '');

  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    showStatus('Copied to clipboard.', 'success');
  } catch {
    showStatus('Could not copy to clipboard.', 'error');
  }
}

function handleQuoteAction(event) {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const card = button.closest('.quote-card');
  if (!card) return;
  const id = card.dataset.id;
  const action = button.dataset.action;

  if (action === 'delete') {
    if (confirm('Delete this quote?')) {
      deleteQuote(id);
      renderQuotes();
      showStatus('Quote deleted.', 'success');
    }
  } else if (action === 'edit') {
    editQuote(id);
  } else if (action === 'favorite') {
    toggleFavorite(id);
    renderQuotes();
  } else if (action === 'copy') {
    copyQuote(id);
  }
}

// --- Search, filter, random ---

function handleSearch() {
  searchQuery = SEARCH_INPUT.value;
  renderQuotes();
}

function handleTagFilter() {
  selectedTag = TAG_FILTER.value;
  renderQuotes();
}

function handleRandom() {
  const quote = getRandomQuote();
  if (!quote) {
    RANDOM_SECTION.hidden = false;
    RANDOM_QUOTE.innerHTML = 'No quotes yet.';
    return;
  }
  const html = `${escapeHtml(quote.text)}<cite>— ${escapeHtml(quote.author || 'Unknown')}</cite>`;
  RANDOM_SECTION.hidden = false;
  RANDOM_QUOTE.innerHTML = html;
}

// --- Export / import ---

function exportToJson() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const date = new Date().toISOString().split('T')[0];
  a.href = url;
  a.download = `quotes-backup-${date}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showStatus('Backup downloaded.', 'success');
}

function importFromFile(file) {
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const imported = JSON.parse(e.target.result);
      if (!imported || !Array.isArray(imported.quotes)) {
        throw new Error('Invalid backup file.');
      }
      if (confirm(`Import ${imported.quotes.length} quotes? This will replace your current collection.`)) {
        state = {
          version: imported.version || 1,
          updatedAt: new Date().toISOString(),
          quotes: imported.quotes.map((q) => ({
            id: q.id || generateId(),
            text: String(q.text || ''),
            author: String(q.author || ''),
            favorite: Boolean(q.favorite),
            tags: Array.isArray(q.tags) ? q.tags.map(String).map((t) => t.toLowerCase().trim()) : [],
            createdAt: q.createdAt || new Date().toISOString(),
            updatedAt: q.updatedAt || new Date().toISOString(),
          })),
        };
        saveState();
        renderQuotes();
        showStatus('Backup imported.', 'success');
      }
    } catch (err) {
      showStatus(err.message || 'Import failed.', 'error');
    }
  };
  reader.onerror = () => showStatus('Could not read file.', 'error');
  reader.readAsText(file);
}

function handleImport(event) {
  const file = event.target.files[0];
  if (!file) return;
  importFromFile(file);
  IMPORT_INPUT.value = '';
}

// --- Status toast ---

let statusTimeout;
function showStatus(message, type = 'info') {
  STATUS_MESSAGE.textContent = message;
  STATUS_MESSAGE.className = 'status-message visible ' + type;
  clearTimeout(statusTimeout);
  statusTimeout = setTimeout(() => {
    STATUS_MESSAGE.classList.remove('visible');
  }, 3000);
}

// --- Debounce helper ---

function debounce(fn, delay) {
  let timeout;
  return (...args) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => fn(...args), delay);
  };
}

// --- Initialization ---

function init() {
  FORM.addEventListener('submit', handleFormSubmit);
  CANCEL_BTN.addEventListener('click', () => {
    resetForm();
    renderQuotes();
  });
  SEARCH_INPUT.addEventListener('input', debounce(handleSearch, 150));
  TAG_FILTER.addEventListener('change', handleTagFilter);
  RANDOM_BTN.addEventListener('click', handleRandom);
  EXPORT_BTN.addEventListener('click', exportToJson);
  IMPORT_INPUT.addEventListener('change', handleImport);
  QUOTES_LIST.addEventListener('click', handleQuoteAction);

  renderTagFilter();
  renderQuotes();
}

init();
