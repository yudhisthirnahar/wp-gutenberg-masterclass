/**
 * Posts Grid Block — Edit Component
 *
 * =========================================================================
 * LESSON: useSelect + @wordpress/core-data
 * =========================================================================
 *
 * This block teaches the most important data-fetching pattern in Gutenberg:
 * reading from the WordPress Redux store using `useSelect`.
 *
 * CORE CONCEPT — THE WORDPRESS REDUX STORE:
 * Gutenberg uses Redux (via @wordpress/data) for ALL state management.
 * The store has multiple "namespaces" (called "stores"):
 *
 *   'core'             → WordPress entities (posts, users, taxonomies, media...)
 *   'core/blocks'      → Registered block types
 *   'core/block-editor' → Current editor state (selected block, insertion point...)
 *   'core/editor'      → Current post being edited
 *   'core/notices'     → Admin notification messages
 *   'core/preferences' → User preferences
 *
 * READING FROM THE STORE:
 * `useSelect( ( select ) => { ... }, [ deps ] )`
 *
 *   - Subscribes the component to store changes.
 *   - Re-runs the selector function when store state changes.
 *   - Re-runs when `deps` change (like a useMemo/useCallback).
 *   - Returns whatever the selector function returns.
 *
 * WRITING TO THE STORE:
 * `useDispatch( 'core' )` → returns action creators.
 * e.g., `const { saveEntityRecord } = useDispatch( 'core' )`
 *
 * =========================================================================
 * PERFORMANCE: WHY useSelect IS BETTER THAN useEffect + fetch
 * =========================================================================
 *
 * BAD PATTERN (seen in many tutorials — DO NOT DO THIS):
 * ```
 * const [posts, setPosts] = useState([]);
 * useEffect(() => {
 *   fetch('/wp-json/wp/v2/posts')
 *     .then(r => r.json())
 *     .then(setPosts);
 * }, []);
 * ```
 *
 * PROBLEMS:
 * - Not cached: if 3 blocks use this, 3 separate HTTP requests are made.
 * - Not integrated: if a post is saved in another tab, this won't update.
 * - No loading state: you have to manage it manually.
 * - Authentication: bare fetch doesn't include WordPress nonces automatically.
 * - Memory leaks: if the component unmounts before fetch resolves, setPosts
 *   runs on an unmounted component (see cleanup notes in Block 3).
 *
 * GOOD PATTERN (this file):
 * ```
 * const posts = useSelect( select =>
 *   select('core').getEntityRecords('postType', 'post', queryArgs)
 * , [queryArgs]);
 * ```
 *
 * BENEFITS:
 * ✅ Cached: same query from 10 blocks = 1 request.
 * ✅ Auto-updates when posts change.
 * ✅ Built-in loading state via `hasFinishedResolution`.
 * ✅ Authenticated automatically (uses WP REST API nonce).
 * ✅ No memory leak risk.
 */

import { __ } from '@wordpress/i18n';
import { useBlockProps, InspectorControls } from '@wordpress/block-editor';
import {
	PanelBody,
	RangeControl,
	ToggleControl,
	SelectControl,
	Spinner,
	Placeholder,
} from '@wordpress/components';
import { useSelect } from '@wordpress/data';
import { store as coreStore } from '@wordpress/core-data';

/**
 * =========================================================================
 * A NOTE ON IMPORTS: `store as coreStore`
 * =========================================================================
 * `@wordpress/core-data` exports a `store` object that is the proper way
 * to reference the 'core' data store. It's equivalent to the string 'core',
 * but using the store object is preferred because:
 *
 * 1. It's type-safe (TypeScript/IDE autocompletion works).
 * 2. If the store name ever changes, imports update automatically.
 * 3. It's the pattern the WordPress team uses and recommends.
 *
 * So: `select( coreStore )` ≡ `select( 'core' )` — but prefer the former.
 */

/**
 * Formats a date string for display. Defined outside the component (static).
 *
 * @param {string} dateString - ISO 8601 date string.
 * @returns {string} Human-readable date.
 */
function formatDate( dateString ) {
	return new Date( dateString ).toLocaleDateString( undefined, {
		year: 'numeric',
		month: 'long',
		day: 'numeric',
	} );
}

/**
 * The Edit component for the dynamic Posts Grid block.
 *
 * @param {Object} props
 * @param {Object} props.attributes
 * @param {Function} props.setAttributes
 */
export default function Edit( { attributes, setAttributes } ) {
	const {
		postCount,
		categoryId,
		showExcerpt,
		showDate,
		showThumbnail,
		columns,
	} = attributes;

	const blockProps = useBlockProps( {
		className: `posts-grid-editor columns-${ columns }`,
	} );

	/**
	 * =========================================================================
	 * STEP 1: FETCH CATEGORIES FOR THE DROPDOWN
	 * =========================================================================
	 *
	 * `useSelect` runs synchronously on first render and returns whatever
	 * is currently in the store. If the data isn't loaded yet, selectors
	 * return `undefined`. React re-renders when the data arrives.
	 *
	 * `getEntityRecords( kind, name, query )`:
	 *   kind  → 'postType' | 'taxonomy' | 'root' | etc.
	 *   name  → 'post' | 'page' | 'category' | 'tag' | etc.
	 *   query → REST API query params (per_page, orderby, etc.)
	 *
	 * IMPORTANT: The `query` object must be STABLE between renders.
	 * If you create the query object inside `useSelect` without memoizing it,
	 * it creates a new object every render → infinite fetch loop!
	 *
	 * BEST PRACTICE: Either define query outside the component (for static
	 * queries) or use `useMemo()` for dynamic queries.
	 */
	const { categories, isLoadingCategories } = useSelect( ( select ) => {
		const { getEntityRecords, isResolving } = select( coreStore );

		// Static query — defined here is fine since it never changes.
		const categoriesQuery = { per_page: 100, hide_empty: true };

		return {
			categories: getEntityRecords(
				'taxonomy',
				'category',
				categoriesQuery
			),
			isLoadingCategories: isResolving( 'getEntityRecords', [
				'taxonomy',
				'category',
				categoriesQuery,
			] ),
		};
	}, [] ); // `[]` deps = only fetch once. Categories don't change during editing.

	/**
	 * =========================================================================
	 * STEP 2: FETCH THE ACTUAL POSTS
	 * =========================================================================
	 *
	 * This `useSelect` HAS a dependency: `[ postCount, categoryId ]`.
	 * When either changes (user adjusts RangeControl or SelectControl),
	 * the selector re-runs with the new values, triggering a new fetch
	 * (or returning from cache if that exact query was fetched before).
	 *
	 * `isResolving` vs `hasFinishedResolution`:
	 *   isResolving        → TRUE while the request is in flight.
	 *   hasFinishedResolution → TRUE after the request has completed (success or fail).
	 *   Use `!hasFinishedResolution` to show a loading state that includes
	 *   the initial state BEFORE any request has started.
	 *
	 * WHY SEPARATE useSelect CALLS?
	 * Each `useSelect` should be a focused, cohesive data slice.
	 * Combining categories + posts in one would create a larger dependency
	 * array and harder-to-read code. Separate calls are fine — they both
	 * subscribe to the same store and don't cause extra HTTP requests.
	 */
	const { posts, isLoadingPosts } = useSelect(
		( select ) => {
			const { getEntityRecords, isResolving } = select( coreStore );

			const postsQuery = {
				per_page: postCount,
				status: 'publish',
				_embed: true, // Fetches featured media, author info in one request.
				...( categoryId > 0 ? { categories: categoryId } : {} ),
			};

			return {
				posts: getEntityRecords( 'postType', 'post', postsQuery ),
				isLoadingPosts: isResolving( 'getEntityRecords', [
					'postType',
					'post',
					postsQuery,
				] ),
			};
		},
		// IMPORTANT: List every value from attributes used inside this useSelect.
		// Missing a dep → stale data when attributes change → hard-to-find bug.
		[ postCount, categoryId ]
	);

	/**
	 * =========================================================================
	 * BUILD CATEGORY OPTIONS FOR SelectControl
	 * =========================================================================
	 *
	 * `categories` is `undefined` while loading, then an array.
	 * We guard with `?? []` (nullish coalescing) to prevent `.map()` on null.
	 *
	 * This maps raw API objects `{ id, name, count }` to the format
	 * SelectControl expects: `{ label, value }`.
	 */
	const categoryOptions = [
		{ label: __( 'All Categories', 'wp-gutenberg-masterclass' ), value: 0 },
		...( categories ?? [] ).map( ( cat ) => ( {
			label: cat.name,
			value: cat.id,
		} ) ),
	];

	/**
	 * =========================================================================
	 * RENDER HELPERS
	 * =========================================================================
	 *
	 * Extract complex JSX into small functions or variables for readability.
	 * Keep these INSIDE the component if they need closure over props/state,
	 * or move OUTSIDE if they're purely presentational.
	 */

	/**
	 * Renders a single post card for the editor preview.
	 * Uses `_embedded` data from the `_embed=true` query param.
	 *
	 * @param {Object} post - WP post object with _embedded data.
	 */
	function renderPostCard( post ) {
		// `_embedded['wp:featuredmedia']` contains the featured image data.
		// Guard carefully — the post may not have a featured image.
		const featuredImage = post._embedded?.[ 'wp:featuredmedia' ]?.[ 0 ];
		const imageUrl =
			featuredImage?.media_details?.sizes?.medium?.source_url ??
			featuredImage?.source_url ??
			null;

		return (
			<div key={ post.id } className="posts-grid__item">
				{ showThumbnail && imageUrl && (
					<div className="posts-grid__thumbnail">
						{ /**
						 * In the editor preview, we use a real <img> tag.
						 * On the frontend, the PHP render_callback uses the_post_thumbnail()
						 * which generates responsive srcset automatically.
						 * The editor preview is "good enough" — exact match isn't required.
						 */ }
						<img
							src={ imageUrl }
							alt={ post.title.rendered }
							loading="lazy"
						/>
					</div>
				) }

				<div className="posts-grid__content">
					{ /**
					 * `post.title.rendered` contains the title with HTML entities decoded.
					 * (e.g., `&amp;` → `&`). It's safe to render as HTML via
					 * dangerouslySetInnerHTML because WordPress has already sanitized it.
					 *
					 * Never dangerouslySetInnerHTML with user-controlled strings from
					 * outside WordPress — only use it for WP-managed content.
					 */ }
					<h3
						className="posts-grid__title"
						dangerouslySetInnerHTML={ {
							__html: post.title.rendered,
						} }
					/>

					{ showDate && (
						<time
							className="posts-grid__date"
							dateTime={ post.date }
						>
							{ formatDate( post.date ) }
						</time>
					) }

					{ showExcerpt && (
						<div
							className="posts-grid__excerpt"
							dangerouslySetInnerHTML={ {
								__html: post.excerpt.rendered,
							} }
						/>
					) }
				</div>
			</div>
		);
	}

	/**
	 * =========================================================================
	 * RENDERING STATES
	 * =========================================================================
	 *
	 * A dynamic block's editor view typically has 3 states:
	 * 1. LOADING  → Show a spinner while data is being fetched.
	 * 2. EMPTY    → Show a Placeholder when no posts are found.
	 * 3. READY    → Show the post grid preview.
	 *
	 * `Placeholder` is a WordPress component that provides a consistent
	 * empty state UI, used throughout Gutenberg (see the Image block, etc.).
	 *
	 * IMPORTANT: The EDITOR preview doesn't need to pixel-match the frontend.
	 * It just needs to communicate the STRUCTURE to the author. The PHP
	 * render_callback controls the exact frontend output.
	 */

	const isLoading = isLoadingPosts || posts === undefined;
	const hasPosts = posts && posts.length > 0;

	return (
		<>
			<InspectorControls>
				<PanelBody
					title={ __( 'Post Settings', 'wp-gutenberg-masterclass' ) }
					initialOpen={ true }
				>
					{ /**
					 * RangeControl → A slider with number input.
					 *
					 * IMPORTANT: `value` must be a number, not a string.
					 * Block attributes from block.json with `"type": "integer"` are numbers.
					 * But always verify — some edge cases can produce strings.
					 * `Number( value )` or `parseInt( value, 10 )` can save you.
					 */ }
					<RangeControl
						label={ __(
							'Number of Posts',
							'wp-gutenberg-masterclass'
						) }
						value={ postCount }
						onChange={ ( value ) =>
							setAttributes( { postCount: value } )
						}
						min={ 1 }
						max={ 12 }
						step={ 1 }
						help={ __(
							'How many posts to display.',
							'wp-gutenberg-masterclass'
						) }
					/>

					<RangeControl
						label={ __( 'Columns', 'wp-gutenberg-masterclass' ) }
						value={ columns }
						onChange={ ( value ) =>
							setAttributes( { columns: value } )
						}
						min={ 1 }
						max={ 4 }
						step={ 1 }
					/>

					{ /**
					 * SelectControl for category.
					 * Show a disabled "Loading..." option while categories are fetching.
					 * This provides immediate feedback to the author.
					 */ }
					<SelectControl
						label={ __(
							'Filter by Category',
							'wp-gutenberg-masterclass'
						) }
						value={ categoryId }
						options={
							isLoadingCategories
								? [
										{
											label: __(
												'Loading categories…',
												'wp-gutenberg-masterclass'
											),
											value: 0,
										},
								  ]
								: categoryOptions
						}
						onChange={ ( value ) =>
							setAttributes( { categoryId: Number( value ) } )
						}
						disabled={ isLoadingCategories }
					/>
				</PanelBody>

				<PanelBody
					title={ __(
						'Display Options',
						'wp-gutenberg-masterclass'
					) }
					initialOpen={ false } // Collapsed by default — secondary settings.
				>
					<ToggleControl
						label={ __(
							'Show Thumbnail',
							'wp-gutenberg-masterclass'
						) }
						checked={ showThumbnail }
						onChange={ ( v ) =>
							setAttributes( { showThumbnail: v } )
						}
					/>
					<ToggleControl
						label={ __(
							'Show Excerpt',
							'wp-gutenberg-masterclass'
						) }
						checked={ showExcerpt }
						onChange={ ( v ) =>
							setAttributes( { showExcerpt: v } )
						}
					/>
					<ToggleControl
						label={ __( 'Show Date', 'wp-gutenberg-masterclass' ) }
						checked={ showDate }
						onChange={ ( v ) => setAttributes( { showDate: v } ) }
					/>
				</PanelBody>
			</InspectorControls>

			<div { ...blockProps }>
				{ isLoading && (
					<div className="posts-grid__loading">
						{ /**
						 * `<Spinner>` is the standard WordPress loading indicator.
						 * Always use it instead of a custom spinner — consistent UX.
						 */ }
						<Spinner />
						<p>
							{ __(
								'Loading posts…',
								'wp-gutenberg-masterclass'
							) }
						</p>
					</div>
				) }

				{ ! isLoading && ! hasPosts && (
					<Placeholder
						icon="grid-view"
						label={ __( 'Posts Grid', 'wp-gutenberg-masterclass' ) }
						instructions={ __(
							'No posts found. Try changing the category filter or publishing some posts.',
							'wp-gutenberg-masterclass'
						) }
					/>
				) }

				{ ! isLoading && hasPosts && (
					<div className={ `posts-grid__grid columns-${ columns }` }>
						{ posts.map( renderPostCard ) }
					</div>
				) }
			</div>
		</>
	);
}
