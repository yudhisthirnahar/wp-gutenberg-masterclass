# WP Gutenberg Masterclass

A production-ready WordPress Gutenberg block plugin demonstrating VIP-grade coding standards, real-world API integration, dynamic server-rendered blocks, and advanced React/block editor patterns. Built for both **learning** and **production** use.

---

## Table of Contents

- [Features](#features)
- [Included Blocks](#included-blocks)
- [Requirements](#requirements)
- [Installation](#installation)
  - [Option 1 — Manual Install (ZIP)](#option-1--manual-install-zip)
  - [Option 2 — Clone from Git](#option-2--clone-from-git)
- [Development Setup](#development-setup)
- [Build Commands](#build-commands)
- [Project Structure](#project-structure)
- [How It Works](#how-it-works)
- [Coding Standards](#coding-standards)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)
- [License](#license)

---

## Features

- **4 custom Gutenberg blocks** covering static, dynamic, API-driven, and media-upload patterns
- **WordPress VIP standards** — sanitization, escaping, capability checks, and secure HTTP requests throughout
- **Modern React patterns** — `useSelect`, `useEffect`, `AbortController`, controlled components
- **REST API proxy** — server-side GitHub API integration with transient caching
- **Fully translatable** — all user-facing strings wrapped in i18n functions
- **PHP 8.1+** type declarations and strict typing

---

## Included Blocks

| Block | Type | Description |
|-------|------|-------------|
| **Callout** | Static | Rich-text callout box with customizable style, icon, and colors via Inspector Controls |
| **Posts Grid** | Dynamic | Server-rendered post grid with category filter, column layout, and excerpt/date toggles |
| **GitHub Card** | API (Hybrid Static) | Fetches a GitHub profile via a REST proxy, caches data, and renders a static card on the frontend |
| **Media Card** | Static | Image/media upload block using `wp.media` with VIP-compliant `MediaUpload` component |

---

## Requirements

| Dependency | Version |
|------------|---------|
| WordPress | 6.4 or higher |
| PHP | 8.1 or higher |
| Node.js | 18.x or higher (for development) |
| npm | 9.x or higher (for development) |

---

## Installation

### Option 1 — Manual Install (ZIP)

1. Download or clone the repository
2. Run the build step (see [Development Setup](#development-setup)) to generate the `build/` directory
3. Zip the entire `wp-gutenberg-masterclass/` folder (including `build/` but excluding `node_modules/`)
4. In your WordPress admin, go to **Plugins → Add New → Upload Plugin**
5. Upload the ZIP file and click **Install Now**
6. Click **Activate**

### Option 2 — Clone from Git

```bash
# Navigate to your WordPress plugins directory
cd /path/to/wordpress/wp-content/plugins/

# Clone the repository
git clone https://github.com/yudhisthirnahar/wp-gutenberg-masterclass.git

# Enter the plugin directory
cd wp-gutenberg-masterclass

# Install dependencies
npm install

# Build the blocks
npm run build
```

Then activate the plugin from **Plugins** in your WordPress admin dashboard.

---

## Development Setup

### 1. Install Node.js dependencies

```bash
cd wp-content/plugins/wp-gutenberg-masterclass
npm install
```

### 2. Build for production

```bash
npm run build
```

This compiles all source files from `blocks/` into optimized assets in `build/`.

### 3. Start development mode (watch)

```bash
npm run start
```

This watches for file changes in `blocks/` and automatically recompiles. Use this during active development — reload the block editor to see your changes.

### 4. Activate the plugin

Go to **WordPress Admin → Plugins** and activate **WP Gutenberg Masterclass**.

> **Note:** The blocks will **not** appear in the editor unless you run `npm run build` (or `npm run start`) first. The plugin reads compiled assets from the `build/` directory.

---

## Build Commands

| Command | Description |
|---------|-------------|
| `npm run build` | Compile all blocks for production (minified, optimized) |
| `npm run start` | Watch mode — recompiles on every file change |
| `npm run lint:js` | Lint JavaScript files using WordPress coding standards |
| `npm run lint:css` | Lint CSS/SCSS files using WordPress coding standards |
| `npm run format` | Auto-format source files |
| `npm run packages-update` | Update `@wordpress/*` packages to latest versions |

---

## Project Structure

```
wp-gutenberg-masterclass/
├── wp-gutenberg-masterclass.php   ← Main plugin file (PHP entry point)
├── package.json                   ← npm config & build scripts
├── .gitignore                     ← Ignores node_modules/ and build/
│
├── blocks/                        ← SOURCE files (what you edit)
│   ├── callout/
│   │   ├── block.json             ← Block metadata (source of truth)
│   │   ├── index.js               ← Block registration entry point
│   │   ├── edit.js                ← Editor component (React)
│   │   ├── save.js                ← Frontend save output
│   │   └── style.css              ← Shared styles (editor + frontend)
│   ├── posts-grid/
│   │   ├── block.json
│   │   ├── index.js
│   │   ├── edit.js
│   │   └── style.css
│   ├── github-card/
│   │   ├── block.json
│   │   ├── index.js
│   │   ├── edit.js
│   │   ├── save.js
│   │   └── style.css
│   └── media-card/
│       ├── block.json
│       ├── index.js
│       ├── edit.js
│       ├── save.js
│       └── style.css
│
├── build/                         ← COMPILED output (auto-generated)
│   ├── callout/
│   │   ├── index.js
│   │   ├── index.asset.php
│   │   ├── style-index.css
│   │   └── block.json
│   └── ...
│
└── node_modules/                  ← npm dependencies (not committed)
```

---

## How It Works

### Static Blocks (Callout, Media Card)

```
Author edits in editor → save() generates HTML → HTML stored in post_content → Visitor sees stored HTML
```

The `save()` function runs in the editor and its output is saved directly into the WordPress database. No PHP is involved on the frontend.

### Dynamic Blocks (Posts Grid)

```
Author configures settings → Attributes saved as JSON → On page load, PHP render_callback() runs → Fresh HTML generated
```

The block's PHP `render_callback` runs on every page view, querying the database for the latest posts. Content is always fresh.

### API Blocks (GitHub Card)

```
Editor: User enters username → useEffect triggers → apiFetch calls WP REST proxy
→ PHP proxy calls GitHub API → Response cached in transient → Data saved to block attributes
Frontend: save() reads cached data from attributes → Renders static HTML (no JS needed)
```

The REST proxy (`/wp-json/wp-gutenberg-masterclass/v1/github-user/<username>`) handles CORS, caching (1 hour), and rate limiting.

---

## Coding Standards

This plugin follows **WordPress VIP coding standards**:

- ✅ `defined( 'ABSPATH' ) || exit;` at the top of every PHP file
- ✅ All input sanitized — `absint()`, `sanitize_text_field()`, `wp_kses_post()`
- ✅ All output escaped — `esc_html()`, `esc_attr()`, `esc_url()`
- ✅ No raw SQL — uses `WP_Query` and `get_posts()` exclusively
- ✅ HTTP requests via `wp_safe_remote_get()` only
- ✅ REST endpoints protected with `current_user_can()` capability checks
- ✅ All strings wrapped in translation functions (`__()`, `esc_html__()`)
- ✅ Transient-based caching for external API responses

---

## Troubleshooting

### Blocks don't appear in the editor

- Make sure you've run `npm run build` — the plugin loads compiled assets from the `build/` directory.
- Check that the plugin is activated in **Plugins → Installed Plugins**.
- Enable `WP_DEBUG` in `wp-config.php` and check for errors:
  ```php
  define( 'WP_DEBUG', true );
  define( 'WP_DEBUG_LOG', true );
  ```

### `npm run build` fails

- Ensure Node.js 18+ is installed: `node --version`
- Delete `node_modules/` and reinstall:
  ```bash
  rm -rf node_modules package-lock.json
  npm install
  npm run build
  ```

### GitHub Card block shows "Error fetching data"

- Verify you are logged in to WordPress (the REST endpoint requires `edit_posts` capability).
- Check the GitHub username is valid.
- GitHub API has a rate limit of 60 requests/hour for unauthenticated requests. Cached responses refresh every hour.

### PHP version error on activation

The plugin requires PHP 8.1 or higher. Check your PHP version:
```bash
php --version
```

---

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Install dependencies: `npm install`
4. Start dev mode: `npm run start`
5. Make your changes in the `blocks/` directory
6. Lint your code: `npm run lint:js && npm run lint:css`
7. Build for production: `npm run build`
8. Commit and push your changes
9. Open a Pull Request

---

## License

This plugin is licensed under the [GPL-2.0-or-later](https://www.gnu.org/licenses/gpl-2.0.html).

---
---

# Complete Learning Guide

> A production-ready reference plugin following WordPress VIP standards.
> This guide documents every concept, pattern, pitfall, and best practice demonstrated in the code.

---

## Table of Contents — Learning Guide

1. [Plugin Architecture & VIP Standards](#1-plugin-architecture--vip-standards)
2. [Block Registration & block.json](#2-block-registration--blockjson)
3. [Block 1: Static Callout Block](#3-block-1-static-callout-block)
4. [Block 2: Dynamic Posts Grid Block](#4-block-2-dynamic-posts-grid-block)
5. [Block 3: GitHub Profile Card (API Block)](#5-block-3-github-profile-card-api-block)
6. [React Concepts in Gutenberg](#6-react-concepts-in-gutenberg)
7. [Data Flow Deep Dive](#7-data-flow-deep-dive)
8. [Common Mistakes & How to Avoid Them](#8-common-mistakes--how-to-avoid-them)
9. [Tips & Tricks](#9-tips--tricks)
10. [What `npm run build` Does](#10-what-npm-run-build-does)
11. [WordPress VIP Checklist](#11-wordpress-vip-checklist)

---

## 1. Plugin Architecture & VIP Standards

### File Structure

```
wp-gutenberg-masterclass/
├── wp-gutenberg-masterclass.php   ← Main plugin file (PHP entry point)
├── package.json                   ← NPM config (@wordpress/scripts)
├── README.md                      ← This document
│
├── blocks/                        ← SOURCE files (what you write)
│   ├── callout/
│   │   ├── block.json             ← Block metadata (THE source of truth)
│   │   ├── index.js               ← Entry point: registerBlockType()
│   │   ├── edit.js                ← Editor React component
│   │   ├── save.js                ← Save function (static HTML output)
│   │   └── style.css              ← Shared frontend + editor styles
│   ├── posts-grid/
│   └── github-card/
│
└── build/                         ← COMPILED files (generated by npm run build)
    ├── callout/
    │   ├── index.js               ← Compiled & minified JS
    │   ├── style-index.css        ← Compiled CSS
    │   └── block.json             ← Copied from source
    └── ...
```

### WordPress VIP Core Standards

| Standard | Rule | Example |
|----------|------|---------|
| Direct access | `defined('ABSPATH') \|\| exit;` at top of every PHP file | Prevents URL-based file access |
| Sanitize input | `absint()`, `sanitize_text_field()`, `wp_kses_post()` | Before using any attribute in PHP |
| Escape output | `esc_html()`, `esc_attr()`, `esc_url()` | Before echoing anything |
| No raw SQL | Use `WP_Query`, `get_posts()`, `get_term()` | Never `$wpdb->query()` for blocks |
| HTTP requests | `wp_remote_get()` only | Never `curl`, `file_get_contents()` |
| Namespacing | Prefix all functions/classes with plugin slug | `WP_Gutenberg_Masterclass_` |
| Constants | Define with plugin prefix | `WP_GUTENBERG_MASTERCLASS_VERSION` |
| Translation | Wrap all strings in `__()` or `esc_html__()` | Matches Text Domain in header |
| Capabilities | Always check `current_user_can()` | On REST endpoints especially |
| Nonces | Verify on any write operation | REST uses automatic nonce via `apiFetch` |

### Sanitization vs Escaping — The Critical Distinction

These are DIFFERENT operations and are BOTH required:

```php
// SANITIZE = Clean data BEFORE saving to database
$count = absint( $_POST['count'] );          // For integers
$title = sanitize_text_field( $_POST['title'] );   // For plain text
$html  = wp_kses_post( $_POST['content'] ); // For HTML content
$url   = esc_url_raw( $_POST['link'] );     // For URLs going to DB

// ESCAPE = Encode data BEFORE outputting to HTML
echo esc_html( $title );       // For text in HTML content
echo esc_attr( $class );       // For HTML attribute values
echo esc_url( $permalink );    // For URLs in href/src
echo wp_kses_post( $content ); // For HTML with allowed tags
```

**Memory aid**: Sanitize on the way IN. Escape on the way OUT.

---

## 2. Block Registration & block.json

### What is block.json?

`block.json` is the SINGLE SOURCE OF TRUTH for a block's metadata. It replaces the old approach of passing settings directly to `registerBlockType()`. WordPress reads it to:

- Register the block name, title, category, icon, description
- Define the attribute schema (name, type, default, sourcing)
- Declare which JS/CSS assets to load (and when)
- Configure block supports (align, color, spacing, etc.)

### Critical block.json Fields

```json
{
  "$schema": "https://schemas.wp.org/trunk/block.json",
  "apiVersion": 3,           // Always use 3 (latest as of WP 6.3+)
  "name": "namespace/name",  // MUST be unique globally. namespace = plugin slug.
  "version": "1.0.0",

  "attributes": {
    "myText": {
      "type": "string",
      "default": "Hello"
      // Stored in: block comment JSON (<!-- wp:namespace/name {"myText":"..."} -->)
    },
    "richContent": {
      "type": "string",
      "source": "html",       // Extracted FROM the saved HTML (not block comment)
      "selector": ".my-class" // The CSS selector to find in saved HTML
    },
    "isEnabled": {
      "type": "boolean",
      "default": true
    },
    "count": {
      "type": "integer",
      "default": 3,
      "minimum": 1,
      "maximum": 12           // WordPress validates against schema on save
    }
  },

  "supports": {
    "html": false,            // Prevents "Edit as HTML" — recommended for complex blocks
    "align": ["wide", "full"],// Allows wide/full-width alignment
    "color": {
      "background": true,     // Adds background color panel automatically
      "text": true
    },
    "spacing": {
      "padding": true,        // Adds padding controls automatically
      "margin": ["top","bottom"]
    }
  },

  "editorScript": "file:./index.js",  // Loaded ONLY in editor
  "style": "file:./style-index.css",  // Loaded EVERYWHERE (editor + frontend)
  "editorStyle": "file:./editor.css", // Loaded ONLY in editor
  "viewScript": "file:./view.js"      // Loaded ONLY on frontend (for interactive blocks)
}
```

### Attribute Source Options

| Source | What it reads | Use for |
|--------|---------------|---------|
| *(none)* | Block comment JSON | Most attributes — simple, reliable |
| `"html"` | Inner HTML of `selector` | RichText content |
| `"text"` | Text content (no tags) of `selector` | Plain text fields |
| `"attribute"` | An HTML attribute of `selector` | `href`, `src`, `alt`, etc. |
| `"query"` | Array of matches | Repeatable items (list items, etc.) |

**Recommendation**: Use `source: "html"` only for `RichText` fields. Use no `source` (block comment JSON) for everything else — it's simpler and doesn't require matching HTML structure.

---

## 3. Block 1: Static Callout Block

### Concept: Static Block

```
Author edits → save() runs → HTML stored in DB → Visitor sees HTML
```

**Key files**: `blocks/callout/edit.js`, `blocks/callout/save.js`

### The Edit/Save Contract

```js
// edit.js — What the author SEES and EDITS
export default function Edit({ attributes, setAttributes }) {
  return (
    <div {...useBlockProps({ className: 'callout' })}>
      <RichText
        tagName="p"          // Must match save()!
        className="callout__content"  // Must match block.json selector!
        value={attributes.content}
        onChange={(v) => setAttributes({ content: v })}
      />
    </div>
  );
}

// save.js — What gets STORED IN THE DATABASE
export default function save({ attributes }) {
  return (
    <div {...useBlockProps.save({ className: 'callout' })}>
      <RichText.Content
        tagName="p"          // Must match edit()!
        className="callout__content"  // Must match block.json selector!
        value={attributes.content}
      />
    </div>
  );
}
```

### RichText — The Most Important Editor Component

```js
<RichText
  tagName="h2"              // HTML tag rendered (default: 'div')
  className="my-heading"
  value={attributes.title}  // Current HTML value (controlled)
  onChange={(v) => setAttributes({ title: v })}
  placeholder="Type here…"

  // Restrict formatting toolbar buttons:
  allowedFormats={[
    'core/bold',
    'core/italic',
    'core/link',
    'core/code',
    'core/strikethrough',
    // 'core/image', 'core/keyboard', etc.
  ]}
  // [] = no formatting (plain text)
  // Omit = all formats allowed

  multiline={false}  // true = Enter creates new block-level element
/>
```

### Inspector Controls vs Block Controls

```
InspectorControls → RIGHT SIDEBAR (Settings panel)
                    For: less-used settings, detailed options, toggles
                    Always visible when block is selected

BlockControls     → TOOLBAR (floating bar above block)
                    For: frequently changed settings, alignment, type switches
                    Only visible when block is hovered/selected
```

---

## 4. Block 2: Dynamic Posts Grid Block

### Concept: Dynamic Block

```
Author configures → attributes saved to DB (as JSON in block comment)
                 → On page load: PHP render_callback runs
                 → PHP reads attributes, queries DB, outputs HTML
```

**Key files**: `blocks/posts-grid/edit.js`, main PHP file (`render_posts_grid_block()`)

### useSelect — Reading WordPress Store Data

```js
import { useSelect } from '@wordpress/data';
import { store as coreStore } from '@wordpress/core-data';

// Pattern:
const { posts, isLoading } = useSelect(
  (select) => {
    const { getEntityRecords, isResolving } = select(coreStore);

    const query = { per_page: 3, status: 'publish' };

    return {
      posts:     getEntityRecords('postType', 'post', query),
      isLoading: isResolving('getEntityRecords', ['postType', 'post', query]),
    };
  },
  []  // deps: re-run when these change
);

// posts === undefined  → Still loading (first render)
// posts === null       → Error or empty
// posts === []         → No results
// posts === [{...}]    → Data available
```

### Common getEntityRecords Queries

```js
// Posts
getEntityRecords('postType', 'post', { per_page: 5, status: 'publish', _embed: true })

// Pages
getEntityRecords('postType', 'page', { per_page: -1, status: 'publish' })

// Custom Post Type
getEntityRecords('postType', 'product', { per_page: 10, category: 42 })

// Categories
getEntityRecords('taxonomy', 'category', { per_page: 100, hide_empty: true })

// Tags
getEntityRecords('taxonomy', 'post_tag', { per_page: 50 })

// Users
getEntityRecords('root', 'user', { per_page: 20, who: 'authors' })

// Single post by ID
getEntityRecord('postType', 'post', 123)
```

### Dynamic Block PHP render_callback

```php
// In PHP, register with render_callback:
register_block_type( $block_dir, [
  'render_callback' => function( array $attributes, string $content ): string {
    $count = absint( $attributes['postCount'] ?? 3 ); // ALWAYS sanitize!

    $posts = get_posts([
      'posts_per_page'      => $count,
      'no_found_rows'       => true,  // Performance: skip COUNT(*)
      'update_post_meta_cache' => false,  // Performance: skip meta preload
    ]);

    if ( empty( $posts ) ) return ''; // Always handle empty state

    ob_start();
    foreach ( $posts as $post ) {
      // Always escape output:
      echo esc_html( $post->post_title );
    }
    return ob_get_clean();
  },
]);
```

### wp_reset_postdata() — Critical!

```php
$query = new WP_Query([...]);
while ( $query->have_posts() ) {
  $query->the_post();
  // ... render ...
}
wp_reset_postdata(); // ← MANDATORY after custom WP_Query loop!
// Without this: $post global stays as the last queried post
// → Any subsequent code (other blocks!) thinks that IS the current post
// → the_title(), the_permalink(), etc. return wrong data
```

---

## 5. Block 3: GitHub Profile Card (API Block)

### Concept: API Block with Hybrid Static Save

```
Editor: User types username
     → useEffect fires → apiFetch calls WP REST proxy
     → WP REST proxy calls GitHub API (server-side, bypasses CORS)
     → Response cached in transient → returned to JS
     → setAttributes({ cachedData: data }) → data saved to DB

Frontend: save() reads cachedData from attributes
       → Renders static HTML → No JS, no fetch, fully cacheable
```

### useEffect — The Complete Guide

```js
// SYNTAX:
useEffect(
  () => {
    // EFFECT BODY: Runs after render.
    // Side effects: fetch, timers, subscriptions, DOM operations.

    // OPTIONAL: Return a cleanup function.
    return () => {
      // CLEANUP: Runs before next effect OR on unmount.
      // Cancel fetches, clear timers, unsubscribe.
    };
  },
  [dep1, dep2]  // DEPENDENCY ARRAY
);

// DEPENDENCY ARRAY BEHAVIORS:
useEffect(() => { ... });           // No array = runs after EVERY render (usually wrong!)
useEffect(() => { ... }, []);       // Empty array = runs ONCE after mount (componentDidMount)
useEffect(() => { ... }, [userId]); // Array = runs when userId changes
```

### The Complete AbortController Pattern

```js
useEffect(() => {
  // STEP 1: Guard against empty/invalid input
  if (!username) return;

  // STEP 2: Create AbortController for this effect run
  const controller = new AbortController();

  // STEP 3: Set loading state
  setStatus('loading');

  // STEP 4: Fetch with the controller's signal
  apiFetch({
    path: `/my-plugin/v1/data/${username}`,
    signal: controller.signal  // ← KEY: links fetch to this controller
  })
  .then((data) => {
    // STEP 5: On success, update state/attributes
    setAttributes({ cachedData: data });
    setStatus('success');
  })
  .catch((error) => {
    // STEP 6: On error, check for AbortError FIRST
    if (error.name === 'AbortError') {
      return; // Controlled cancellation — ignore silently
    }
    // Real error — show to user
    setError(error.message);
    setStatus('error');
  });

  // STEP 7: Return cleanup function
  return () => {
    controller.abort(); // Cancel if unmounted or deps changed
  };
}, [username]); // Re-run when username changes
```

### The 4 Async States Pattern

```js
const FETCH_STATUS = {
  IDLE:    'idle',     // Nothing happening, waiting for user input
  LOADING: 'loading',  // Request in progress
  ERROR:   'error',    // Something went wrong
  SUCCESS: 'success',  // Data received and ready
};

// Usage in JSX:
{status === FETCH_STATUS.IDLE    && <EmptyState />}
{status === FETCH_STATUS.LOADING && <Spinner />}
{status === FETCH_STATUS.ERROR   && <ErrorMessage message={errorMsg} />}
{status === FETCH_STATUS.SUCCESS && <DataDisplay data={data} />}
```

### apiFetch vs fetch — Always use apiFetch

```js
// ❌ BAD: Raw fetch in Gutenberg blocks
fetch('/wp-json/wp/v2/posts')
  .then(r => r.json())  // Doesn't handle WP errors correctly
  .then(data => ...);   // Not authenticated (missing nonce)

// ✅ GOOD: apiFetch
import apiFetch from '@wordpress/api-fetch';

apiFetch({ path: '/wp/v2/posts' })
  // Automatic: adds X-WP-Nonce header
  // Automatic: prepends REST root URL
  // Automatic: throws on 4xx/5xx (unlike fetch)
  .then(data => ...)
  .catch(error => ...); // error = { code, message } from WordPress

// With AbortController:
apiFetch({
  path: '/wp/v2/posts',
  signal: controller.signal,
  method: 'POST',
  data: { title: 'New Post' },  // For POST/PUT requests
});
```

---

## 6. React Concepts in Gutenberg

### Hooks Reference for Block Development

| Hook | When to use | Example |
|------|-------------|---------|
| `useState` | UI-only state (not saved to DB) | Loading flags, draft values, open panels |
| `useEffect` | Side effects: fetch, timers, subscriptions | API calls, event listeners |
| `useRef` | Mutable values without re-render | AbortController, timer IDs, previous values |
| `useCallback` | Memoize functions for stable references | Handlers passed to child components |
| `useMemo` | Memoize expensive computations | Derived data, sorted lists, filtered arrays |
| `useSelect` | Read from WordPress store | Posts, users, editor state |
| `useDispatch` | Write to WordPress store | Save post, add notice |
| `useBlockProps` | Block wrapper attributes (REQUIRED) | Outer div in edit() |

### useRef — When and Why

```js
// USE CASE 1: Store a mutable value that doesn't need to cause re-renders
const abortControllerRef = useRef(null);
// abortControllerRef.current = new AbortController(); // No re-render on change

// USE CASE 2: Access a DOM element
const inputRef = useRef(null);
// <input ref={inputRef} /> → inputRef.current is the <input> DOM element
// inputRef.current.focus(); // Direct DOM access

// USE CASE 3: Track previous value
const prevUsernameRef = useRef(username);
useEffect(() => {
  if (prevUsernameRef.current !== username) {
    // Username changed! Do something.
  }
  prevUsernameRef.current = username; // Update for next render
}, [username]);

// USE CASE 4: Avoid stale closures in intervals
const countRef = useRef(count);
countRef.current = count; // Always current value
useEffect(() => {
  const id = setInterval(() => {
    console.log(countRef.current); // Always reads current value
  }, 1000);
  return () => clearInterval(id);
}, []); // Safe: no stale closure because we use ref, not count directly
```

### useCallback vs useMemo

```js
// useCallback: memoize a FUNCTION
const handleClick = useCallback(
  (event) => {
    setAttributes({ clicked: true });
  },
  [setAttributes] // Deps: only re-create if setAttributes changes (it never does)
);
// → Same function reference between renders → child components don't needlessly re-render

// useMemo: memoize a VALUE (result of a computation)
const sortedPosts = useMemo(
  () => posts?.slice().sort((a, b) => a.title.localeCompare(b.title)) ?? [],
  [posts] // Only re-sort when posts array changes
);
// → Don't re-sort on every render — only when posts actually change
```

### Controlled vs Uncontrolled Components in Gutenberg

Gutenberg components (TextControl, SelectControl, RangeControl, etc.) are all **controlled** — you provide `value` and `onChange`. There is no internal state.

```js
// CONTROLLED (correct for Gutenberg):
<TextControl
  value={attributes.title}           // Source of truth = attribute
  onChange={(v) => setAttributes({ title: v })}  // Update attribute on change
/>

// If you render this and the attribute is "Hello":
// → Input shows "Hello"
// → User types "o" → "Hello" + "o" = "Helloo"
// → onChange called with "Helloo"
// → setAttributes({ title: "Helloo" })
// → Component re-renders with value="Helloo"
// → Input shows "Helloo" ✅

// UNCONTROLLED (avoid in blocks — you lose the source of truth):
<input defaultValue={attributes.title} />  // ❌ Don't do this
```

---

## 7. Data Flow Deep Dive

### How Block Attributes Travel Through WordPress

```
1. AUTHOR OPENS EDITOR
   ↓
   WordPress loads post_content from DB:
   <!-- wp:my-plugin/my-block {"count":5,"color":"blue"} -->
   <div class="wp-block-...">...saved HTML...</div>
   <!-- /wp:my-plugin/my-block -->

2. GUTENBERG PARSES THE BLOCK
   ↓
   Finds the block comment JSON → { count: 5, color: "blue" }
   Extracts HTML-sourced attributes from the saved markup
   Merges with block.json defaults
   → Final attributes = { count: 5, color: "blue", showDate: true }

3. GUTENBERG CALLS edit()
   ↓
   Edit({ attributes: { count:5, color:"blue", showDate:true }, setAttributes, ... })
   React renders the editor UI

4. AUTHOR CHANGES A VALUE (e.g., moves slider to count=8)
   ↓
   RangeControl calls onChange(8)
   Component calls setAttributes({ count: 8 })
   WordPress store updates: attributes = { count:8, color:"blue", showDate:true }
   React re-renders Edit with new attributes

5. AUTHOR CLICKS SAVE
   ↓
   save({ attributes: { count:8, color:"blue", showDate:true } }) is called
   save() returns JSX → serialized to HTML string
   WordPress stores in post_content:
   <!-- wp:my-plugin/my-block {"count":8,"color":"blue","showDate":true} -->
   <div class="...">...new HTML...</div>
   <!-- /wp:my-plugin/my-block -->

6. VISITOR LOADS THE PAGE
   ↓
   For STATIC blocks: WordPress outputs the stored HTML directly (fast!)
   For DYNAMIC blocks: WordPress calls render_callback(attributes) → fresh HTML
```

### The WordPress Data Store (Redux Mental Model)

```
@wordpress/data = Redux-like state management

STORES (namespaces):
┌─────────────────────────────────────────────────────────┐
│ 'core'              (alias: coreStore from @wordpress/core-data)
│   → Posts, pages, users, taxonomies, media, settings
│   → getEntityRecords, getEntityRecord, getUser, etc.
│
│ 'core/block-editor'
│   → Currently selected block, insertion point, block list
│   → getSelectedBlock, getBlocks, getBlockAttributes
│
│ 'core/editor'
│   → Currently edited post
│   → getCurrentPost, isPublishSidebarOpened, isSavingPost
│
│ 'core/notices'
│   → Admin notice messages
│   → createSuccessNotice, createErrorNotice
│
│ 'core/preferences'
│   → User preferences (features enabled/disabled)
│   → isFeatureActive
└─────────────────────────────────────────────────────────┘

READ (useSelect):
const post = useSelect(select => select('core/editor').getCurrentPost(), []);

WRITE (useDispatch):
const { createSuccessNotice } = useDispatch('core/notices');
createSuccessNotice('Saved!', { type: 'snackbar' });
```

---

## 8. Common Mistakes & How to Avoid Them

### Mistake #1: Missing useEffect Cleanup (Most Dangerous)

```js
// ❌ WRONG — Memory leak + race condition
useEffect(() => {
  fetch('/api/data')
    .then(r => r.json())
    .then(data => setData(data)); // Runs even if component unmounted!
}, []);

// ✅ CORRECT — Always clean up
useEffect(() => {
  const controller = new AbortController();

  fetch('/api/data', { signal: controller.signal })
    .then(r => r.json())
    .then(data => setData(data))
    .catch(err => {
      if (err.name !== 'AbortError') setError(err);
    });

  return () => controller.abort();
}, []);
```

### Mistake #2: Missing wp_reset_postdata()

```php
// ❌ WRONG — $post global stays set to last queried post
$my_query = new WP_Query(['posts_per_page' => 3]);
while ($my_query->have_posts()) {
  $my_query->the_post();
  // ... render ...
}
// Next block that calls the_title() gets WRONG data!

// ✅ CORRECT
while ($my_query->have_posts()) {
  $my_query->the_post();
  // ... render ...
}
wp_reset_postdata(); // Reset $post global!
```

### Mistake #3: Creating Objects/Arrays in useSelect Without Memoizing

```js
// ❌ WRONG — Creates new object every render = infinite fetch loop
const posts = useSelect((select) => {
  const query = { per_page: 5 }; // New object every render!
  return select('core').getEntityRecords('postType', 'post', query);
}); // Missing dependency array too!

// ✅ CORRECT — Stable query object
const postsQuery = useMemo(
  () => ({ per_page: postCount }), // Only recreated when postCount changes
  [postCount]
);
const posts = useSelect(
  (select) => select('core').getEntityRecords('postType', 'post', postsQuery),
  [postsQuery]
);
// OR: destructure specific values (not the whole attributes object) into deps
```

### Mistake #4: Using Hooks in save()

```js
// ❌ WRONG — save() is not a React component lifecycle
export default function save({ attributes }) {
  const [isExpanded, setIsExpanded] = useState(false); // ERROR! No hooks in save!

  useEffect(() => {
    console.log('mounted'); // ERROR! No effects in save!
  }, []);

  return <div>...</div>;
}

// ✅ CORRECT — save() is a pure function
export default function save({ attributes }) {
  // No hooks. No state. No effects. Just compute the output.
  const blockProps = useBlockProps.save(); // useBlockProps.save() is allowed!
  return <div {...blockProps}>{ attributes.content }</div>;
}
```

### Mistake #5: Forgetting useBlockProps

```js
// ❌ WRONG — Block won't work properly in editor, no classes/attributes
export default function Edit({ attributes }) {
  return (
    <div className="my-block">  {/* Missing useBlockProps! */}
      {attributes.content}
    </div>
  );
}

// ✅ CORRECT
export default function Edit({ attributes }) {
  const blockProps = useBlockProps({ className: 'my-block' });
  return (
    <div {...blockProps}>  {/* Required! Merges className + many other props */}
      {attributes.content}
    </div>
  );
}
```

### Mistake #6: Not Escaping PHP Output

```php
// ❌ WRONG — XSS vulnerability
echo '<div class="' . $attributes['className'] . '">';
echo $post->post_title;

// ✅ CORRECT
echo '<div class="' . esc_attr( $attributes['className'] ) . '">';
echo esc_html( $post->post_title );

// ✅ ALSO CORRECT for full HTML
echo wp_kses_post( $some_html_content );
```

### Mistake #7: Not Handling the Loading State

```js
// ❌ WRONG — Crashes if posts is undefined (still loading)
const { posts } = useSelect(select => ({
  posts: select('core').getEntityRecords('postType', 'post', query)
}), []);

return (
  <div>
    {posts.map(post => <div key={post.id}>{post.title.rendered}</div>)}
    {/* TypeError: Cannot read properties of undefined (reading 'map') */}
  </div>
);

// ✅ CORRECT — Guard against undefined
return (
  <div>
    { !posts && <Spinner /> }
    { posts && posts.length === 0 && <p>No posts found.</p> }
    { posts?.map(post => <div key={post.id}>{post.title.rendered}</div>) }
  </div>
);
```

### Mistake #8: Using String Store Names Instead of Imported Constants

```js
// ❌ LESS IDEAL — String can be mistyped, no IDE support
const posts = useSelect(select => select('core').getEntityRecords(...));

// ✅ BETTER — Type-safe, IDE autocompletion
import { store as coreStore } from '@wordpress/core-data';
import { store as blockEditorStore } from '@wordpress/block-editor';
import { store as editorStore } from '@wordpress/editor';

const posts = useSelect(select => select(coreStore).getEntityRecords(...));
```

---

## 9. Tips & Tricks

### TIP 1: `_embed: true` — Get Related Data in One Request

```js
getEntityRecords('postType', 'post', {
  per_page: 5,
  _embed: true  // Fetches: author, featured media, terms in ONE request
})
// Access via: post._embedded['wp:featuredmedia'][0], post._embedded.author[0]
```

### TIP 2: `no_found_rows: true` for Performance

```php
// When you don't need pagination, skip the COUNT(*) query:
$query = new WP_Query([
  'posts_per_page'  => 5,
  'no_found_rows'   => true,  // Saves 1 DB query per call
]);
```

### TIP 3: Draft Username Pattern for Text Inputs

When you want to avoid triggering an expensive operation (API call, attribute update) on every keystroke:

```js
const [draftUsername, setDraftUsername] = useState(username);

// Input updates local state only (no API call):
<TextControl value={draftUsername} onChange={setDraftUsername} />

// Confirm button commits to attributes (triggers fetch via useEffect):
<Button onClick={() => setAttributes({ username: draftUsername })}>
  Load
</Button>
```

### TIP 4: get_block_wrapper_attributes() for PHP Dynamic Blocks

```php
// In render_callback, always use this instead of manual class building:
$wrapper_attrs = get_block_wrapper_attributes([
  'class' => 'my-additional-class',
]);

echo "<div {$wrapper_attrs}>...</div>";
// Automatically includes: the block's className, color styles, spacing styles
// from the block supports API. Essential for full theme compatibility.
```

### TIP 5: Define Static Data Outside Components

```js
// ❌ BAD: New object on every render = breaks memoization
function Edit({ attributes }) {
  const OPTIONS = [      // Re-created every render!
    { label: 'A', value: 'a' },
    { label: 'B', value: 'b' },
  ];
  return <SelectControl options={OPTIONS} ... />;
}

// ✅ GOOD: Defined once, reused
const OPTIONS = [
  { label: 'A', value: 'a' },
  { label: 'B', value: 'b' },
];
function Edit({ attributes }) {
  return <SelectControl options={OPTIONS} ... />;
}
```

### TIP 6: useSelect Dependency Arrays

```js
// Selecting attributes INDIVIDUALLY prevents over-re-running:
const { postCount, categoryId } = attributes;

const posts = useSelect(
  (select) => select(coreStore).getEntityRecords('postType', 'post', {
    per_page: postCount,
    categories: categoryId,
  }),
  [postCount, categoryId] // Only re-run when THESE specific values change
);

// ❌ DON'T use the whole attributes object:
const posts = useSelect(
  (select) => ...,
  [attributes] // Re-runs on EVERY attribute change (even unrelated ones like color)
);
```

### TIP 7: Transient Caching for External APIs

```php
function get_external_data($param) {
  $cache_key = 'my_plugin_' . md5($param);
  $cached = get_transient($cache_key);

  if (false !== $cached) {
    return $cached; // Cache hit — return immediately
  }

  $response = wp_remote_get("https://api.example.com/{$param}");

  if (is_wp_error($response)) {
    return $response; // Return WP_Error, don't cache
  }

  $data = json_decode(wp_remote_retrieve_body($response), true);

  // Cache for 1 hour (won't be re-fetched for 3600 seconds)
  set_transient($cache_key, $data, HOUR_IN_SECONDS);
  // WordPress time constants: MINUTE_IN_SECONDS, HOUR_IN_SECONDS,
  //                          DAY_IN_SECONDS, WEEK_IN_SECONDS, MONTH_IN_SECONDS, YEAR_IN_SECONDS

  return $data;
}
```

### TIP 8: Block Deprecation API

When you MUST change `save()` (static blocks only):

```js
registerBlockType('my-plugin/my-block', {
  // ... current edit/save ...

  // Deprecations: old versions of the block that can still be parsed
  deprecated: [
    {
      // Version 1 attributes (the old schema)
      attributes: {
        text: { type: 'string', source: 'html', selector: '.old-class' }
      },

      // Version 1 save function
      save({ attributes }) {
        return <p className="old-class">{attributes.text}</p>;
      },

      // Optional: migrate old attributes to new schema
      migrate(oldAttributes) {
        return { content: oldAttributes.text };  // Map old → new
      }
    }
  ]
});
```

---

## 10. What `npm run build` Does

`@wordpress/scripts` runs webpack configured for WordPress blocks:

1. Compiles JSX → JavaScript (via Babel)
2. Compiles modern JS (ESNext) → browser-compatible JS
3. Externalizes `@wordpress/*`, `react`, `react-dom` → uses global `wp.*` objects
4. Compiles CSS (+ SCSS if configured)
5. Generates `*.asset.php` files with versioning and dependency arrays
6. Outputs everything to `/build/` directory

```
build/
├── callout/
│   ├── index.js           ← Compiled block JS
│   ├── index.asset.php    ← { dependencies: ['wp-blocks', ...], version: '...' }
│   ├── style-index.css    ← Compiled CSS
│   └── block.json         ← Copied from source
```

WordPress uses `*.asset.php` to auto-enqueue the right dependencies (no manual `wp_register_script` needed when using `register_block_type()` with a directory path).

---

## 11. WordPress VIP Checklist

Use this before submitting any block plugin for VIP review:

**PHP:**
- [ ] Every PHP file has `defined('ABSPATH') || exit;`
- [ ] All user input is sanitized (`absint`, `sanitize_text_field`, `wp_kses_post`, etc.)
- [ ] All output is escaped (`esc_html`, `esc_attr`, `esc_url`, `wp_kses_post`)
- [ ] All user-facing strings are wrapped in translation functions
- [ ] No direct database queries preffered (`$wpdb->query()`) — use `WP_Query`, `get_posts()`, etc.
- [ ] `wp_reset_postdata()` after every custom `WP_Query` loop
- [ ] HTTP requests use `wp_remote_get()` / `wp_remote_post()` (never `curl`, `file_get_contents`)
- [ ] REST endpoints check `current_user_can()` in `permission_callback`
- [ ] External API responses are whitelisted/sanitized before caching/returning
- [ ] No `error_log()` in production code (wrap in `WP_DEBUG` check)
- [ ] Proper plugin header with all required fields
- [ ] No global functions (use classes or namespaced functions)

**JavaScript:**
- [ ] All `useEffect` calls with async operations have cleanup (AbortController or equivalent)
- [ ] `useBlockProps()` spread on the outermost element of `edit()`
- [ ] `useBlockProps.save()` spread on the outermost element of `save()`
- [ ] `save()` is a pure function (no hooks, no side effects, no randomness)
- [ ] `tagName` in `RichText` matches between `edit()` and `save()`
- [ ] `className` for sourced attributes matches block.json `selector` values
- [ ] External links have `rel="noopener noreferrer"`
- [ ] All `@wordpress/*` imports (not from 'react' directly)
- [ ] `useSelect` has proper dependency arrays
- [ ] No `dangerouslySetInnerHTML` with untrusted content

**Performance:**
- [ ] `no_found_rows: true` in `WP_Query` when not paginating
- [ ] `update_post_meta_cache: false` when not using custom meta
- [ ] External API responses cached with transients or object cache
- [ ] Static options/constants defined outside components
- [ ] Appropriate `useCallback`/`useMemo` for stable references

---

*Built with ❤️ following WordPress VIP standards. Study the code, run it, break it, fix it — that's how you learn.*
