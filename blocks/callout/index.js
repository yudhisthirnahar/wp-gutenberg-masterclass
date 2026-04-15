/**
 * Block 1: Callout Box — STATIC BLOCK
 *
 * =========================================================================
 * WHAT IS A STATIC BLOCK?
 * =========================================================================
 * A static block's `save()` function produces the final HTML that is stored
 * in the database as post_content. When a visitor loads the page, WordPress
 * simply renders that stored HTML — no PHP callback, no database query at
 * render time.
 *
 * STATIC vs DYNAMIC (choose carefully):
 *   Static  → Perfect for presentational content (callouts, quotes, cards).
 *             Save HTML is exact, fast, cacheable.
 *             Downside: Changing save() = "block validation error" on old posts.
 *
 *   Dynamic → Required when content needs to stay fresh (post lists, user data).
 *             PHP render_callback runs on every page view.
 *             Downside: More server load; can't be full-page-cached as easily.
 *
 * RULE OF THUMB: If the output depends on EDITOR INPUT only → Static.
 *                If the output depends on DATABASE state → Dynamic.
 *
 * FILE STRUCTURE FOR A BLOCK:
 *   index.js      → Entry point: imports edit/save, calls registerBlockType().
 *   edit.js       → React component shown IN THE EDITOR (what the author sees).
 *   save.js       → Pure function that returns the STORED HTML.
 *   block.json    → Block metadata: name, attributes, supports, asset references.
 *   style.css     → Styles applied on BOTH frontend AND editor.
 *   editor.css    → Styles applied ONLY in the editor (e.g., placeholder styles).
 *
 * =========================================================================
 * WORDPRESS PACKAGES (THE `@wordpress/*` ECOSYSTEM)
 * =========================================================================
 * WordPress ships its own set of JavaScript packages that you should always
 * prefer over third-party libraries:
 *
 *   @wordpress/blocks          → registerBlockType, createBlock, etc.
 *   @wordpress/block-editor    → RichText, InspectorControls, useBlockProps, etc.
 *   @wordpress/components      → Gutenberg UI primitives (SelectControl, Toggle, etc.)
 *   @wordpress/element         → WordPress's React wrapper (same as React in practice)
 *   @wordpress/i18n            → __, _n, _x for translations
 *   @wordpress/data            → useSelect, useDispatch, global state management
 *   @wordpress/core-data       → Pre-built selectors for posts, users, taxonomies
 *   @wordpress/api-fetch       → Authenticated WordPress REST API fetching
 *
 * WHY @wordpress/element instead of React directly?
 * Import from @wordpress/element, NOT from 'react'.
 * WordPress controls the React version and exposes it as a global.
 * Using 'react' directly can cause version mismatches or double-loading React.
 */

/**
 * WordPress dependencies.
 *
 * IMPORTANT: These imports are EXTERNALIZED by @wordpress/scripts' webpack config.
 * They don't get bundled into your JS file. Instead, webpack replaces them with
 * references to the global `wp.*` objects that WordPress enqueues.
 *
 * Example: `import { __ } from '@wordpress/i18n'` compiles to use `wp.i18n.__`
 *
 * This means your bundle is tiny (no React, no jQuery bundled in).
 * WordPress loads those as separate scripts with proper dependency management.
 */
import { registerBlockType } from '@wordpress/blocks';

// Import our compiled block.json metadata.
// @wordpress/scripts resolves this and registers attributes/supports automatically.
import metadata from './block.json';

// Import the editor component and the save function.
import Edit from './edit';
import save from './save';

// Import block-specific styles. @wordpress/scripts handles CSS modules.
import './style.css';

/**
 * =========================================================================
 * registerBlockType — THE CORE REGISTRATION FUNCTION
 * =========================================================================
 *
 * Signature: registerBlockType( name, settings )
 *
 *   name     → Must match `name` in block.json. Format: "namespace/block-name"
 *               Namespace should be unique to your plugin. Use plugin slug.
 *
 *   settings → Object with: title, description, category, icon, edit, save.
 *              When passing block.json as first arg (modern pattern below),
 *              metadata fields like title/icon are read from block.json.
 *
 * MODERN PATTERN: Pass metadata object (imported from block.json) as the
 * first argument. WordPress then uses block.json as the source of truth.
 *
 * LEGACY PATTERN (avoid): registerBlockType( 'namespace/name', { title, edit, save } )
 * This duplicates data already in block.json. Modern tooling prefers the below.
 */
registerBlockType( metadata.name, {
	/**
	 * `edit` → The React component rendered in the BLOCK EDITOR (Gutenberg).
	 * The editor user sees this. It can be interactive, fetch data, show UI controls.
	 * It receives `props` with: attributes, setAttributes, clientId, isSelected, etc.
	 */
	edit: Edit,

	/**
	 * `save` → A PURE FUNCTION that returns the HTML stored in the database.
	 *
	 * CRITICAL RULES FOR `save()`:
	 * 1. It MUST be a pure function — same attributes IN, same HTML OUT. Always.
	 * 2. NO side effects: no API calls, no state, no `useEffect`, no `console.log`.
	 * 3. NO random values: no `Math.random()`, no `Date.now()`, no `uuid()`.
	 * 4. Use `useBlockProps.save()` (not `useBlockProps()`) for the wrapper.
	 *
	 * WHAT HAPPENS IF SAVE() CHANGES?
	 * WordPress compares the saved HTML in the DB against what save() now produces.
	 * If they differ → "Block Validation Error" in the editor.
	 * Solutions: (a) deprecations API, (b) convert to dynamic block, (c) accept manual recovery.
	 *
	 * VIP TIP: If your block's markup might change, use a dynamic block instead.
	 * The save() for dynamic blocks can simply return `null` — the PHP callback handles HTML.
	 */
	save,
} );
