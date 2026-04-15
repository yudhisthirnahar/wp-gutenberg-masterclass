/**
 * Block 3: GitHub Profile Card — API INTEGRATION BLOCK
 *
 * =========================================================================
 * WHAT THIS BLOCK TEACHES
 * =========================================================================
 *
 * This is the most advanced block in this plugin. It teaches:
 *
 * 1. `useEffect` — side effects in React (data fetching, subscriptions, timers)
 * 2. `useEffect` cleanup — THE #1 MOST IMPORTANT REACT PATTERN TO GET RIGHT
 * 3. `AbortController` — canceling fetch requests
 * 4. `useRef` — mutable values that DON'T trigger re-renders
 * 5. `apiFetch` — WordPress's authenticated, nonce-handling fetch utility
 * 6. REST API proxy — fetching from a WordPress endpoint that calls an external API
 * 7. Loading, error, and success states — the 3-state pattern for async data
 * 8. `cachedData` attribute — persisting API data in the block's attributes
 *    so the frontend doesn't need to fetch at all
 *
 * =========================================================================
 * THE ARCHITECTURE: HYBRID STATIC + API BLOCK
 * =========================================================================
 *
 * This is a clever pattern worth understanding:
 *
 *   EDITOR:
 *   - Author types a GitHub username.
 *   - `useEffect` calls our WP REST proxy → gets GitHub data.
 *   - Data is stored in `cachedData` attribute (inside the block comment in DB).
 *
 *   FRONTEND:
 *   - The `save()` function renders the card using `cachedData`.
 *   - NO PHP render_callback needed.
 *   - NO JavaScript fetch on page load.
 *   - FAST: pure static HTML output, fully cacheable.
 *
 * TRADE-OFF: If the GitHub profile changes, the author must re-save the post.
 * For production, you'd combine this with a scheduled WP-Cron job that
 * re-fetches and updates cached data periodically.
 *
 * This architecture is used by many WordPress embed blocks (Twitter Card,
 * oEmbed blocks, etc.) — it's a proven, VIP-approved pattern.
 */

import { registerBlockType } from '@wordpress/blocks';
import metadata from './block.json';
import Edit from './edit';
import save from './save';
import './style.css';

registerBlockType( metadata.name, {
	edit: Edit,
	save,
} );
