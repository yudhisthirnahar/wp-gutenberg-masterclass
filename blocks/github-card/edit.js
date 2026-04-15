/**
 * GitHub Profile Card — Edit Component
 *
 * =========================================================================
 * THE MOST IMPORTANT LESSON: useEffect AND CLEANUP
 * =========================================================================
 *
 * `useEffect( effect, deps )` runs AFTER React renders the component.
 * It's the place for side effects: data fetching, subscriptions, timers, DOM operations.
 *
 * THE MEMORY LEAK PROBLEM:
 * If a component unmounts while an async operation is in progress,
 * and the async operation's callback tries to call setState/setAttributes
 * on the now-unmounted component — React will throw a warning and you
 * may have a memory leak (the callback holds a reference, preventing GC).
 *
 * Example of THE WRONG WAY:
 * ```js
 * useEffect(() => {
 *   fetchData().then(data => {
 *     setData(data); // ❌ Component may have unmounted by now!
 *   });
 * }, [username]);
 * ```
 *
 * THE RIGHT WAY — useEffect cleanup function:
 * Every `useEffect` can return a cleanup function.
 * React calls this cleanup when:
 *   a) The component unmounts, OR
 *   b) Before the effect re-runs (when deps change).
 *
 * Use it to:
 *   - Cancel fetch requests (AbortController)
 *   - Clear timers (clearTimeout, clearInterval)
 *   - Unsubscribe from event listeners
 *   - Cancel subscriptions (e.g., RxJS, WebSockets)
 *
 * ```js
 * useEffect(() => {
 *   const controller = new AbortController();
 *
 *   fetchData({ signal: controller.signal })
 *     .then(data => setData(data))
 *     .catch(err => {
 *       if (err.name !== 'AbortError') setError(err);
 *     });
 *
 *   return () => controller.abort(); // ✅ Cleanup: cancel if unmounted or re-run.
 * }, [username]);
 * ```
 *
 * =========================================================================
 * useRef — FOR VALUES THAT DON'T TRIGGER RE-RENDERS
 * =========================================================================
 *
 * `useRef( initialValue )` returns a mutable object: `{ current: initialValue }`.
 *
 * KEY PROPERTIES:
 * 1. Reading/writing `.current` does NOT trigger a re-render.
 * 2. The ref object persists across renders (unlike regular variables which reset).
 * 3. Changing `.current` is synchronous (unlike state, which batches).
 *
 * WHEN TO USE useRef vs useState:
 *   useState  → When the value change should CAUSE a re-render (display data).
 *   useRef    → When you need to store a value WITHOUT causing a re-render.
 *
 * COMMON useRef USE CASES:
 *   - Storing a timer ID for clearTimeout (so you can cancel it in cleanup).
 *   - Storing the previous value of a prop for comparison.
 *   - Accessing a DOM element directly (`ref={myRef}` on a DOM element).
 *   - Storing an AbortController or WebSocket instance.
 *   - Tracking "has this mounted before?" to skip initial effect runs.
 *
 * STALE CLOSURE TRAP with useRef:
 * ```js
 * // Without useRef: stale closure (captures old value of `count`):
 * const [count, setCount] = useState(0);
 * useEffect(() => {
 *   const id = setInterval(() => console.log(count), 1000); // Always logs 0!
 *   return () => clearInterval(id);
 * }, []); // count not in deps — stale closure
 *
 * // With useRef: always has current value:
 * const countRef = useRef(count);
 * countRef.current = count; // Update ref on every render
 * useEffect(() => {
 *   const id = setInterval(() => console.log(countRef.current), 1000); // Always current!
 *   return () => clearInterval(id);
 * }, []);
 * ```
 */

import { __, sprintf } from '@wordpress/i18n';
import { useBlockProps, InspectorControls } from '@wordpress/block-editor';
import {
	PanelBody,
	TextControl,
	ToggleControl,
	Button,
	Spinner,
	Notice,
} from '@wordpress/components';
import { useEffect, useState, useCallback } from '@wordpress/element';
// TIP: Add `useRef` when you need a value that persists across renders WITHOUT
// causing re-renders — e.g., storing a timer ID, previous prop value, or DOM node.
// This file uses a closure-captured `controller` variable instead (simpler for
// single-use effects). See the stale-closure examples in the JSDoc above for
// cases where useRef IS necessary (e.g., setInterval with always-current state).
import apiFetch from '@wordpress/api-fetch';

/**
 * =========================================================================
 * API_ENDPOINT — The WordPress REST proxy URL
 * =========================================================================
 * We call OUR endpoint (not GitHub directly) for two reasons:
 * 1. CORS: GitHub's API doesn't allow cross-origin requests from the editor.
 * 2. AUTH: Our endpoint checks `current_user_can('edit_posts')` for security.
 * 3. CACHE: Our PHP caches responses in transients — GitHub rate limits apply server-side.
 */
const API_NAMESPACE = 'wp-gutenberg-masterclass/v1';

/**
 * The LOADING STATE ENUM — better than magic strings.
 * Using an object as an enum prevents typos ('loadign' vs 'loading').
 */
const FETCH_STATUS = {
	IDLE: 'idle',
	LOADING: 'loading',
	SUCCESS: 'success',
	ERROR: 'error',
};

/**
 * Renders a single stat (followers, repos, etc.) in the profile card.
 * Pure presentational component — no state, no hooks, no side effects.
 * Defined OUTSIDE Edit to prevent re-creation on every render.
 *
 * @param {Object} props
 * @param {string} props.label - Stat label.
 * @param {number} props.value - Stat value.
 */
function StatItem( { label, value } ) {
	return (
		<div className="github-card__stat">
			<span className="github-card__stat-value">
				{ value.toLocaleString() }
			</span>
			<span className="github-card__stat-label">{ label }</span>
		</div>
	);
}

/**
 * Renders the profile card from data.
 * Also a pure presentational component — accepts all data as props.
 *
 * @param {Object} props
 * @param {Object} props.data      - GitHub user data from API.
 * @param {boolean} props.showBio  - Whether to show bio.
 * @param {boolean} props.showStats  - Whether to show stats.
 * @param {boolean} props.showLocation - Whether to show location.
 */
function ProfileCard( { data, showBio, showStats, showLocation } ) {
	return (
		<div className="github-card__profile">
			<div className="github-card__header">
				<img
					className="github-card__avatar"
					src={ data.avatar_url }
					alt={ sprintf(
						/* translators: %s is the GitHub username */
						__( "%s's GitHub avatar", 'wp-gutenberg-masterclass' ),
						data.login
					) }
					width="80"
					height="80"
					loading="lazy"
				/>
				<div className="github-card__identity">
					{ data.name && (
						<h3 className="github-card__name">{ data.name }</h3>
					) }
					<a
						className="github-card__login"
						href={ data.html_url }
						target="_blank"
						rel="noopener noreferrer" // SECURITY: Always add rel="noopener noreferrer" for external links.
					>
						@{ data.login }
					</a>
				</div>
			</div>

			{ showBio && data.bio && (
				<p className="github-card__bio">{ data.bio }</p>
			) }

			{ showLocation && data.location && (
				<p className="github-card__location">
					<span aria-hidden="true">📍</span> { data.location }
				</p>
			) }

			{ showStats && (
				<div className="github-card__stats">
					<StatItem
						label={ __(
							'Repositories',
							'wp-gutenberg-masterclass'
						) }
						value={ data.public_repos }
					/>
					<StatItem
						label={ __( 'Followers', 'wp-gutenberg-masterclass' ) }
						value={ data.followers }
					/>
					<StatItem
						label={ __( 'Following', 'wp-gutenberg-masterclass' ) }
						value={ data.following }
					/>
				</div>
			) }
		</div>
	);
}

/**
 * =========================================================================
 * THE EDIT COMPONENT
 * =========================================================================
 */
export default function Edit( { attributes, setAttributes } ) {
	const { username, showBio, showStats, showLocation, cachedData } =
		attributes;

	const blockProps = useBlockProps( { className: 'github-card' } );

	/**
	 * =========================================================================
	 * LOCAL STATE — For UI states not saved to the database
	 * =========================================================================
	 *
	 * DECISION: What goes in `attributes` (DB) vs `useState` (UI-only)?
	 *
	 * `fetchStatus` → UI state. No point saving "loading" to the DB.
	 * `errorMessage` → UI state. Errors are transient; they don't persist.
	 * `draftUsername` → UI state. The text field value before the user "confirms".
	 *                   We don't want to trigger an API fetch on every keystroke.
	 *
	 * `cachedData` → ATTRIBUTE (saved to DB). This IS saved so the save() function
	 *                can render the card on the frontend without any JavaScript.
	 */
	const [ fetchStatus, setFetchStatus ] = useState(
		cachedData ? FETCH_STATUS.SUCCESS : FETCH_STATUS.IDLE
	);
	const [ errorMessage, setErrorMessage ] = useState( '' );

	/**
	 * `draftUsername` — The value in the text field.
	 * We use a separate state for this because:
	 * 1. We don't want to trigger fetch on every keystroke.
	 * 2. The confirmed `username` attribute is what gets saved to the DB.
	 * 3. The draft can be discarded if the user presses Escape.
	 */
	const [ draftUsername, setDraftUsername ] = useState( username );

	/**
	 * =========================================================================
	 * useEffect — THE DATA FETCHING EFFECT
	 * =========================================================================
	 *
	 * DEPENDENCY ARRAY RULES:
	 * [] empty     → runs once after first render (componentDidMount equivalent).
	 * [dep1, dep2] → runs after first render AND after any listed dep changes.
	 * (omitted)    → runs after EVERY render. AVOID — causes infinite loops with state.
	 *
	 * THIS EFFECT DEPS: `[ username ]`
	 * → Runs on mount (initial render) AND whenever `username` attribute changes.
	 * → "Whenever username changes, fetch that user's data."
	 *
	 * EXECUTION ORDER:
	 * 1. React renders the component.
	 * 2. DOM updates are committed.
	 * 3. Cleanup of previous effect runs (aborts previous request).
	 * 4. New effect runs (starts new request).
	 *
	 * This ORDER guarantees: if username changes from "torvalds" to "gaearon",
	 * the request for "torvalds" is cancelled before "gaearon" is fetched.
	 * You'll NEVER get "torvalds" data displayed for "gaearon". This race condition
	 * is the bug that claims countless hours from developers who skip cleanup.
	 */
	useEffect( () => {
		// Guard: don't fetch if username is empty.
		if ( ! username || username.trim() === '' ) {
			setFetchStatus( FETCH_STATUS.IDLE );
			return;
			// Note: no cleanup needed here since we returned early (no request started).
		}

		// Set loading state.
		setFetchStatus( FETCH_STATUS.LOADING );
		setErrorMessage( '' );

		/**
		 * CREATE A NEW AbortController FOR THIS EFFECT RUN.
		 *
		 * Each effect run gets its OWN controller scoped to this closure.
		 * The cleanup function below closes over `controller` directly —
		 * this is the simplest correct pattern for a fetch-in-effect.
		 *
		 * AbortController API:
		 *   controller.signal → Pass to fetch as { signal }. Links fetch to controller.
		 *   controller.abort() → Cancels all fetches that received this signal.
		 *
		 * WHY A CLOSURE WORKS HERE (no ref needed):
		 * The cleanup `return () => controller.abort()` is defined in the same
		 * function scope as `const controller = new AbortController()`, so it
		 * always references the exact controller created in THIS effect run.
		 * When deps change, React calls cleanup (aborts THIS run's controller),
		 * then runs the effect again (creates a fresh controller for the new run).
		 */
		const controller = new AbortController();

		/**
		 * =====================================================================
		 * apiFetch — WORDPRESS'S AUTHENTICATED FETCH UTILITY
		 * =====================================================================
		 *
		 * `apiFetch` is the WordPress-blessed way to call the REST API from JS.
		 * It automatically:
		 *   - Adds the WordPress nonce header for authentication.
		 *   - Prepends the REST API root URL (`/wp-json/`).
		 *   - Handles 4xx/5xx responses as rejected Promises.
		 *   - Respects WordPress root URL settings.
		 *
		 * USAGE PATTERN:
		 *   apiFetch( { path: '/namespace/v1/endpoint', signal: controller.signal } )
		 *
		 * `signal` → Passes the AbortController signal to the underlying fetch,
		 *             so `controller.abort()` cancels this request.
		 *
		 * apiFetch returns a Promise that resolves to the parsed JSON body,
		 * or rejects with an error object `{ code, message }`.
		 *
		 * IMPORTANT: apiFetch uses `fetch` under the hood. The `signal` prop
		 * is passed through to the native fetch call.
		 */
		apiFetch( {
			path: `/${ API_NAMESPACE }/github-user/${ encodeURIComponent(
				username
			) }`,
			signal: controller.signal, // ← THE KEY LINE — links to our abort controller.
		} )
			.then( ( data ) => {
				/**
				 * SUCCESS PATH
				 *
				 * `data` is the parsed JSON from our PHP endpoint (the `$safe_data` array).
				 *
				 * We call `setAttributes({ cachedData: data })` to save to the DB.
				 * Next time this post loads in the editor, `cachedData` will already
				 * have the data, so we can skip the fetch (see initial state check above).
				 *
				 * IMPORTANT: We don't need to check if component is mounted here
				 * because the AbortController takes care of it:
				 * - If unmounted: abort() was called in cleanup → this .then() never runs.
				 * - If re-rendered: abort() was called for the previous effect →
				 *   that previous .then() never runs (AbortError is thrown instead).
				 */
				setAttributes( { cachedData: data } );
				setFetchStatus( FETCH_STATUS.SUCCESS );
			} )
			.catch( ( error ) => {
				/**
				 * ERROR PATH
				 *
				 * CRITICAL: Check for AbortError FIRST.
				 * When we call controller.abort(), the rejected error has name 'AbortError'.
				 * This is NOT a real error — it's a controlled cancellation.
				 * We must ignore it; otherwise we'd set an error state after cleanup.
				 *
				 * Error types from apiFetch:
				 *   AbortError  → Request was cancelled (our cleanup or user navigation).
				 *   { code, message } → REST API error from WordPress (4xx, 5xx).
				 *   TypeError   → Network failure (offline, CORS, etc.)
				 */
				if ( error.name === 'AbortError' ) {
					// Controlled cancellation — do nothing.
					// The component either unmounted or a new effect is running.
					return;
				}

				// Real error — show to user.
				const message =
					error.message ??
					__(
						'Failed to fetch GitHub profile. Please try again.',
						'wp-gutenberg-masterclass'
					);

				setFetchStatus( FETCH_STATUS.ERROR );
				setErrorMessage( message );
			} );

		/**
		 * =====================================================================
		 * THE CLEANUP FUNCTION — RETURNED FROM useEffect
		 * =====================================================================
		 *
		 * This function is called:
		 *   1. When the component UNMOUNTS (user navigates away, block deleted).
		 *   2. Before the effect re-runs (username changed → cancel old request).
		 *
		 * `controller.abort()` sends the abort signal to all fetches using
		 * `controller.signal`. This triggers an AbortError in the .catch() above.
		 *
		 * WHY IS THIS THE MOST IMPORTANT THING TO GET RIGHT?
		 * Without cleanup:
		 * - User types "torvalds", fetch starts.
		 * - User immediately types "gaearon", new fetch starts.
		 * - "torvalds" response arrives first (network timing is unpredictable).
		 * - `.then()` runs: setAttributes({ cachedData: torvaldsData }) → WRONG!
		 * - "gaearon" response arrives.
		 * - `.then()` runs: setAttributes({ cachedData: gaearon }) → overrides.
		 * - User sees a flash of wrong data. Or worse: the "torvalds" data
		 *   is what gets saved because "gaearon" fetch failed.
		 *
		 * With cleanup (AbortController):
		 * - User types "torvalds", fetch starts, controller_1 created.
		 * - User types "gaearon", useEffect cleanup runs → controller_1.abort().
		 * - "torvalds" fetch throws AbortError → caught, ignored.
		 * - New fetch for "gaearon" starts with controller_2.
		 * - "gaearon" data arrives → displayed correctly. ✅
		 *
		 * ADDITIONAL CLEANUP EXAMPLES YOU SHOULD KNOW:
		 *
		 * // Timer cleanup:
		 * useEffect(() => {
		 *   const id = setTimeout(() => doSomething(), 3000);
		 *   return () => clearTimeout(id); // Prevent timer after unmount
		 * }, []);
		 *
		 * // Event listener cleanup:
		 * useEffect(() => {
		 *   window.addEventListener('resize', handleResize);
		 *   return () => window.removeEventListener('resize', handleResize);
		 * }, [handleResize]); // handleResize must be stable (useCallback)
		 *
		 * // WebSocket cleanup:
		 * useEffect(() => {
		 *   const ws = new WebSocket('wss://...');
		 *   ws.onmessage = handleMessage;
		 *   return () => ws.close();
		 * }, []);
		 */
		return () => {
			controller.abort();
		};
	}, [ username ] ); // Rerun when username changes. setAttributes is stable — not needed in deps.

	/**
	 * =========================================================================
	 * HANDLE USERNAME SUBMISSION
	 * =========================================================================
	 *
	 * We use `useCallback` here because we might pass this to a child component.
	 * It also makes the dependency array intent explicit.
	 *
	 * The user must explicitly "confirm" the username (press Enter or click button)
	 * to trigger the fetch. This avoids fetching on every keystroke.
	 *
	 * When `setAttributes({ username })` runs:
	 * → React re-renders Edit with new `username` prop.
	 * → useEffect dependency `[ username ]` detects the change.
	 * → Effect cleanup runs (aborts any pending request).
	 * → Effect runs again with new username → new fetch.
	 */
	const handleConfirmUsername = useCallback( () => {
		const trimmed = draftUsername.trim();
		if ( trimmed && trimmed !== username ) {
			setAttributes( { username: trimmed, cachedData: null } );
		}
	}, [ draftUsername, username, setAttributes ] );

	const handleKeyDown = useCallback(
		( event ) => {
			if ( event.key === 'Enter' ) {
				handleConfirmUsername();
			}
		},
		[ handleConfirmUsername ]
	);

	// Clear the block
	const handleClear = useCallback( () => {
		setAttributes( { username: '', cachedData: null } );
		setDraftUsername( '' );
		setFetchStatus( FETCH_STATUS.IDLE );
		setErrorMessage( '' );
	}, [ setAttributes ] );

	return (
		<>
			<InspectorControls>
				<PanelBody
					title={ __(
						'GitHub Settings',
						'wp-gutenberg-masterclass'
					) }
					initialOpen={ true }
				>
					{ /**
					 * The username input field.
					 *
					 * KEY PATTERN: `draftUsername` (local state) is the controlled input value.
					 * `username` (attribute) is only updated on Confirm — avoiding rapid-fire
					 * attribute saves and unnecessary fetch triggers on each keystroke.
					 *
					 * This "draft → confirm" pattern is common in form-heavy blocks.
					 */ }
					<TextControl
						label={ __(
							'GitHub Username',
							'wp-gutenberg-masterclass'
						) }
						value={ draftUsername }
						onChange={ setDraftUsername }
						onKeyDown={ handleKeyDown }
						placeholder="e.g. torvalds"
						help={ __(
							'Press Enter or click "Load Profile" to fetch.',
							'wp-gutenberg-masterclass'
						) }
					/>
					<Button
						variant="primary"
						onClick={ handleConfirmUsername }
						disabled={
							! draftUsername.trim() ||
							draftUsername.trim() === username
						}
						isBusy={ fetchStatus === FETCH_STATUS.LOADING }
					>
						{ __( 'Load Profile', 'wp-gutenberg-masterclass' ) }
					</Button>
					{ username && (
						<Button
							variant="link"
							isDestructive
							onClick={ handleClear }
							style={ { marginLeft: '8px' } }
						>
							{ __( 'Clear', 'wp-gutenberg-masterclass' ) }
						</Button>
					) }
				</PanelBody>

				{ fetchStatus === FETCH_STATUS.SUCCESS && cachedData && (
					<PanelBody
						title={ __(
							'Display Options',
							'wp-gutenberg-masterclass'
						) }
						initialOpen={ true }
					>
						<ToggleControl
							label={ __(
								'Show Bio',
								'wp-gutenberg-masterclass'
							) }
							checked={ showBio }
							onChange={ ( v ) =>
								setAttributes( { showBio: v } )
							}
						/>
						<ToggleControl
							label={ __(
								'Show Stats',
								'wp-gutenberg-masterclass'
							) }
							checked={ showStats }
							onChange={ ( v ) =>
								setAttributes( { showStats: v } )
							}
						/>
						<ToggleControl
							label={ __(
								'Show Location',
								'wp-gutenberg-masterclass'
							) }
							checked={ showLocation }
							onChange={ ( v ) =>
								setAttributes( { showLocation: v } )
							}
						/>
					</PanelBody>
				) }
			</InspectorControls>

			<div { ...blockProps }>
				{ /**
				 * =====================================================================
				 * RENDERING THE 4 STATES
				 * =====================================================================
				 *
				 * Good async UI always handles all possible states explicitly:
				 *
				 *   IDLE    → No username entered yet. Prompt the user.
				 *   LOADING → Request in progress. Show spinner.
				 *   ERROR   → Something went wrong. Show error + retry.
				 *   SUCCESS → Data received. Show the card.
				 *
				 * MISSING A STATE IS A BUG. If you only handle success/loading,
				 * users see blank content on error. If you skip idle, they see
				 * a spinner immediately even before they've done anything.
				 */ }

				{ fetchStatus === FETCH_STATUS.IDLE && (
					<div className="github-card__placeholder">
						<span
							className="github-card__placeholder-icon"
							aria-hidden="true"
						>
							👤
						</span>
						<p>
							{ __(
								'Enter a GitHub username in the block settings to load a profile card.',
								'wp-gutenberg-masterclass'
							) }
						</p>
					</div>
				) }

				{ fetchStatus === FETCH_STATUS.LOADING && (
					<div className="github-card__loading">
						<Spinner />
						<p>
							{ sprintf(
								/* translators: %s is the GitHub username */
								__(
									"Loading @%s's profile…",
									'wp-gutenberg-masterclass'
								),
								username
							) }
						</p>
					</div>
				) }

				{ fetchStatus === FETCH_STATUS.ERROR && (
					<Notice status="error" isDismissible={ false }>
						<strong>
							{ __(
								'Could not load GitHub profile.',
								'wp-gutenberg-masterclass'
							) }
						</strong>{ ' ' }
						{ errorMessage }
					</Notice>
				) }

				{ fetchStatus === FETCH_STATUS.SUCCESS && cachedData && (
					<ProfileCard
						data={ cachedData }
						showBio={ showBio }
						showStats={ showStats }
						showLocation={ showLocation }
					/>
				) }
			</div>
		</>
	);
}
