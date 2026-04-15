<?php
/**
 * Plugin Name:       WP Gutenberg Masterclass
 * Plugin URI:        https://github.com/yudhisthirnahar/wp-gutenberg-masterclass
 * Description:       A comprehensive, production-ready Gutenberg block library demonstrating
 *                    WordPress VIP standards, real-world API integration, dynamic blocks,
 *                    and advanced React/block editor patterns. Built for learning & production.
 * Version:           1.0.0
 * Requires at least: 6.4
 * Requires PHP:      8.1
 * Author:            Yudhisthir Nahar
 * Author URI:        https://github.com/yudhisthirnahar
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       wp-gutenberg-masterclass
 * Domain Path:       /languages
 *
 * @package WP_Gutenberg_Masterclass
 *
 * =========================================================================
 * WordPress VIP STANDARD #1: DIRECT ACCESS PROTECTION
 * =========================================================================
 * Always add this line at the top of every PHP file in your plugin.
 * `ABSPATH` is only defined when WordPress is loaded normally.
 * If someone directly requests this PHP file via URL, ABSPATH won't exist
 * and `exit` will terminate execution — preventing information disclosure.
 *
 * Pattern: defined( 'CONSTANT' ) || exit;
 * Note: using `||` (short-circuit OR) is slightly more readable than `if`.
 */

defined( 'ABSPATH' ) || exit;

/**
 * =========================================================================
 * WordPress VIP STANDARD #2: VERSION & CONSTANT DEFINITIONS
 * =========================================================================
 * Define plugin constants ONCE at the top. This centralizes values that
 * are referenced in multiple places. `define()` creates global constants.
 *
 * TIP: Prefix all constants with your plugin's unique namespace to
 * avoid collisions with other plugins.
 *
 * `plugin_dir_path()` → absolute filesystem path (for `include`/`require`)
 * `plugin_dir_url()`  → HTTP URL (for `wp_enqueue_style`/`wp_enqueue_script`)
 * `__FILE__`          → the absolute path of the current file
 */
define( 'WP_GUTENBERG_MASTERCLASS_VERSION', '1.0.0' );
define( 'WP_GUTENBERG_MASTERCLASS_DIR', plugin_dir_path( __FILE__ ) );
define( 'WP_GUTENBERG_MASTERCLASS_URL', plugin_dir_url( __FILE__ ) );
define( 'WP_GUTENBERG_MASTERCLASS_MIN_PHP', '8.1' );
define( 'WP_GUTENBERG_MASTERCLASS_MIN_WP', '6.4' );

/**
 * =========================================================================
 * WordPress VIP STANDARD #3: PHP VERSION COMPATIBILITY CHECK
 * =========================================================================
 * Never assume the server has the right PHP version. WordPress VIP requires
 * PHP 8.1+, but self-hosted sites may run older versions. Graceful failure
 * is better than a fatal error that crashes the entire admin.
 *
 * PATTERN: Check → deactivate → display admin notice → bail early.
 *
 * WHY `register_activation_hook` doesn't fully protect you:
 * It only runs on activation. If someone downgrades PHP after activating,
 * the plugin keeps loading and may crash. So we check on EVERY load.
 */
if ( version_compare( PHP_VERSION, WP_GUTENBERG_MASTERCLASS_MIN_PHP, '<' ) ) {
	add_action(
		'admin_notices',
		function () {
			printf(
				// translators: 1: Required PHP version, 2: Current PHP version.
				'<div class="notice notice-error"><p>%s</p></div>',
				esc_html(
					sprintf(
						/* translators: 1: Required PHP version, 2: Actual PHP version */
						__( 'WP Gutenberg Masterclass requires PHP %1$s or higher. You are running PHP %2$s. Please upgrade.', 'wp-gutenberg-masterclass' ),
						WP_GUTENBERG_MASTERCLASS_MIN_PHP,
						PHP_VERSION
					)
				)
			);
		}
	);
	return; // Bail early — do NOT proceed with plugin loading.
}

/**
 * =========================================================================
 * WordPress VIP STANDARD #4: SINGLE RESPONSIBILITY — THE MAIN CLASS
 * =========================================================================
 * Encapsulate all plugin logic inside a class (or multiple classes).
 *
 * WHY A CLASS?
 * - Namespace isolation: methods/properties won't conflict with other plugins.
 * - Testability: you can instantiate and test in PHPUnit.
 * - Organized hooks: all `add_action`/`add_filter` in one place.
 *
 * WHY `final`?
 * On VIP, marking the main plugin class as `final` signals intent: this class
 * should not be subclassed/extended. Subclassing plugin classes leads to
 * fragile inheritance chains that break on updates.
 *
 * WHY SINGLETON (`instance()` pattern)?
 * WordPress loads the plugin file once per request. The singleton pattern
 * ensures `register_hooks()` is only called once, preventing duplicate hooks.
 * For VIP, prefer explicit instantiation at the bottom of this file
 * over `__construct()` + immediate `new`. This makes the "when does it boot"
 * 100% transparent to code reviewers.
 */
final class WP_Gutenberg_Masterclass {

	/**
	 * Plugin instance.
	 *
	 * @var self|null
	 */
	private static $instance = null;

	/**
	 * =========================================================================
	 * SINGLETON PATTERN
	 * =========================================================================
	 * `static` return type (late static binding) instead of `self` allows
	 * subclasses to return their own instance. Since this class is `final`,
	 * it doesn't matter here, but it's a good habit.
	 *
	 * @return self
	 */
	public static function instance(): self {
		if ( null === self::$instance ) {
			self::$instance = new self();
		}
		return self::$instance;
	}

	/**
	 * Private constructor — enforce singleton, prevent `new` from outside.
	 *
	 * NOTE: On WordPress VIP, it's acceptable to call `register_hooks()` here
	 * OR call it explicitly on the instance returned by `instance()`.
	 * The latter is more testable. We do the latter (see bottom of file).
	 */
	private function __construct() {}

	/**
	 * =========================================================================
	 * HOOK REGISTRATION — THE ENTRY POINT TO ALL PLUGIN BEHAVIOR
	 * =========================================================================
	 * Centralizing all `add_action` / `add_filter` calls here makes it
	 * trivial to audit what the plugin does: just read this method.
	 *
	 * NAMING CONVENTION: Use `[$this, 'method_name']` for instance methods.
	 * Use `[self::class, 'method_name']` or `__CLASS__ . '::method_name'`
	 * for static methods.
	 *
	 * PRIORITY: Default is 10. Lower = earlier. Higher = later.
	 * `PHP_INT_MAX` = run as late as possible (useful for cache-busting).
	 *
	 * @return void
	 */
	public function register_hooks(): void {
		// Register all blocks on `init` — the standard hook for block registration.
		add_action( 'init', array( $this, 'register_blocks' ) );

		// Load translated strings. Must be on `init`, BEFORE block registration.
		add_action( 'init', array( $this, 'load_textdomain' ), 5 );

		// Register a custom REST API endpoint for the GitHub card block.
		// We proxy the GitHub API through WordPress to avoid CORS issues in the editor.
		// See Block 3 (github-card) for why this is necessary.
		add_action( 'rest_api_init', array( $this, 'register_rest_routes' ) );

		// VIP: Hook into `admin_init` to perform admin-only setup.
		add_action( 'admin_init', array( $this, 'check_wp_version' ) );
	}

	/**
	 * Load plugin textdomain for internationalization.
	 *
	 * WordPress VIP STANDARD: All user-facing strings must be wrapped in
	 * translation functions: `__()`, `_e()`, `esc_html__()`, etc.
	 * The text domain MUST match `Text Domain:` in the plugin header.
	 *
	 * @return void
	 */
	public function load_textdomain(): void {
		load_plugin_textdomain(
			'wp-gutenberg-masterclass',
			false,
			dirname( plugin_basename( __FILE__ ) ) . '/languages'
		);
	}

	/**
	 * Check WordPress version and display admin notice if too old.
	 *
	 * @return void
	 */
	public function check_wp_version(): void {
		global $wp_version;
		if ( version_compare( $wp_version, WP_GUTENBERG_MASTERCLASS_MIN_WP, '<' ) ) {
			add_action(
				'admin_notices',
				function () use ( $wp_version ) {
					printf(
						'<div class="notice notice-warning is-dismissible"><p>%s</p></div>',
						esc_html(
							sprintf(
								/* translators: 1: Required WP version, 2: Actual WP version */
								__( 'WP Gutenberg Masterclass works best with WordPress %1$s+. You are on %2$s.', 'wp-gutenberg-masterclass' ),
								WP_GUTENBERG_MASTERCLASS_MIN_WP,
								$wp_version
							)
						)
					);
				}
			);
		}
	}

	/**
	 * =========================================================================
	 * BLOCK REGISTRATION — THE MOST IMPORTANT METHOD IN A BLOCK PLUGIN
	 * =========================================================================
	 *
	 * `register_block_type()` is the primary API for registering blocks in PHP.
	 *
	 * RECOMMENDED PATTERN (used here):
	 *   Pass the PATH to the directory containing `block.json`.
	 *   WordPress reads block.json automatically and registers everything
	 *   defined there — name, title, attributes, script handles, etc.
	 *
	 * WHAT `block.json` DOES:
	 *   - Defines the block name (e.g., `wp-gutenberg-masterclass/callout`)
	 *   - Declares all attributes and their types/defaults
	 *   - References compiled JS/CSS assets (editor script, frontend style, etc.)
	 *   - WordPress reads it and auto-registers those assets
	 *
	 * WHY NOT use `wp_register_script` + `register_block_type( 'name', [...] )`?
	 *   The old style requires you to manually manage asset handles.
	 *   The `block.json` approach is declarative, less error-prone, and is
	 *   the ONLY method supported by WordPress VIP for modern blocks.
	 *
	 * @return void
	 */
	public function register_blocks(): void {
		$blocks = array(
			'callout',     // Block 1: Static block — basic RichText, Inspector Controls.
			'posts-grid',  // Block 2: Dynamic block — server-side render, useSelect.
			'github-card', // Block 3: API block — useEffect, abort controller, REST proxy.
			'media-card',  // Block 4: Media Upload block — wp.media implementation, VIP standards.
		);

		foreach ( $blocks as $block_name ) {
			$block_dir = WP_GUTENBERG_MASTERCLASS_DIR . 'build/' . $block_name;

			// Only register if the build directory exists (prevents errors during dev).
			if ( ! is_dir( $block_dir ) ) {
				// In development, log this so devs know to run `npm run build`.
				if ( defined( 'WP_DEBUG' ) && WP_DEBUG ) {
					// phpcs:ignore WordPress.PHP.DevelopmentFunctions.error_log_error_log
					error_log( "WP Gutenberg Masterclass: Build directory missing for block '{$block_name}'. Run `npm run build`." );
				}
				continue;
			}

			/**
			 * `register_block_type()` accepts:
			 *   (string $path_to_block_json_dir, array $args)
			 *
			 * The second argument $args lets you add PHP-only things that
			 * can't be defined in block.json — most importantly, `render_callback`
			 * for dynamic blocks (the block.json `render` field is the modern alternative).
			 *
			 * For dynamic blocks, we pass a `render_callback` pointing to a PHP method.
			 * Static blocks don't need it — their `save()` function handles frontend HTML.
			 */
			$args = array();

			// Dynamic block: posts-grid renders via PHP for fresh content.
			if ( 'posts-grid' === $block_name ) {
				$args['render_callback'] = array( $this, 'render_posts_grid_block' );
			}

			register_block_type( $block_dir, $args );
		}
	}

	/**
	 * =========================================================================
	 * RENDER CALLBACK FOR THE DYNAMIC `POSTS GRID` BLOCK
	 * =========================================================================
	 *
	 * This PHP function is called on EVERY page load when the `posts-grid`
	 * block appears in the content. The HTML it returns is what visitors see.
	 *
	 * WHY DYNAMIC BLOCKS (render_callback) instead of static save()?
	 *   - Content is always fresh (no stale post data in block HTML).
	 *   - Changes to the template don't require re-saving all posts.
	 *   - Required for anything that reads live database data: posts, users, etc.
	 *   - The trade-off: slightly more server load per page view.
	 *
	 * @param array    $attributes Block attributes from the editor (matches block.json schema).
	 * @param string   $content    The inner content (empty for this block — no InnerBlocks).
	 * @param WP_Block $block      The full block object (useful for block context, etc.).
	 *
	 * @return string The HTML to output on the frontend.
	 */
	public function render_posts_grid_block( array $attributes, string $content, WP_Block $block ): string {
		/**
		 * WordPress VIP STANDARD #5: SANITIZE ALL INPUT
		 * =========================================================================
		 * Block attributes come from the database (stored as post_content JSON).
		 * Even though WordPress validates them against block.json schema,
		 * ALWAYS sanitize before use — especially before database queries.
		 *
		 * `absint()` = absolute integer — converts to positive int, never negative.
		 * Use it for: post counts, IDs, limits, pagination numbers.
		 *
		 * `intval()` allows negative numbers — use for signed values only.
		 * `sanitize_text_field()` strips tags & extra whitespace — use for plain text.
		 * `sanitize_textarea_field()` — like above but preserves newlines.
		 * `wp_kses_post()` — strips disallowed HTML — use for rich text/HTML.
		 * `esc_url_raw()` — sanitize before SAVING to DB.
		 * `esc_url()` — sanitize before OUTPUTTING to HTML attribute.
		 */
		$post_count   = absint( $attributes['postCount'] ?? 3 );
		$category_id  = absint( $attributes['categoryId'] ?? 0 );
		$show_excerpt = (bool) ( $attributes['showExcerpt'] ?? true );
		$show_date    = (bool) ( $attributes['showDate'] ?? true );
		$columns      = absint( $attributes['columns'] ?? 3 );

		// Clamp values to sane limits (VIP requirement: never trust input fully).
		$post_count = max( 1, min( 12, $post_count ) );   // 1–12 posts max.
		$columns    = max( 1, min( 4, $columns ) );         // 1–4 columns max.

		/**
		 * WordPress VIP STANDARD #6: USE WP_QUERY, NEVER DIRECT SQL
		 * =========================================================================
		 * On WordPress VIP, you MUST use `WP_Query` or `get_posts()`.
		 * Direct `$wpdb->query()` requires VIP review and is rarely necessary.
		 *
		 * `get_posts()` is a thin wrapper around WP_Query. Use it for simple queries.
		 * `WP_Query` gives you full control (loops, pagination, etc.).
		 *
		 * TIP: Always set `no_found_rows => true` when you don't need pagination.
		 * This skips the expensive SQL `COUNT(*)` query.
		 *
		 * TIP: `update_post_meta_cache => false` and `update_post_term_cache => false`
		 * skip pre-loading meta/terms you don't need — significant perf win on large sites.
		 */
		$query_args = array(
			'post_type'              => 'post',
			'post_status'            => 'publish',
			'posts_per_page'         => $post_count,
			'no_found_rows'          => true,          // Skip COUNT(*) — we don't paginate.
			'update_post_meta_cache' => false,          // We don't use custom meta here.
			'update_post_term_cache' => false,          // We don't display terms here.
			'ignore_sticky_posts'    => true,           // Don't force sticky posts to top.
		);

		// Only add category filter if a category is actually selected.
		if ( $category_id > 0 ) {
			$query_args['cat'] = $category_id;
		}

		$posts_query = new WP_Query( $query_args );

		// No posts? Return empty string — Gutenberg skips rendering empty strings.
		if ( ! $posts_query->have_posts() ) {
			return '';
		}

		/**
		 * WordPress VIP STANDARD #7: ESCAPE ALL OUTPUT
		 * =========================================================================
		 * Every piece of data output to HTML must be escaped for its context:
		 *
		 * `esc_html()`   — for text nodes: <p><?php esc_html( $title ); ?></p>
		 * `esc_attr()`   — for HTML attributes: <div class="<?php esc_attr( $class ); ?>">
		 * `esc_url()`    — for URLs in href/src: <a href="<?php esc_url( $url ); ?>">
		 * `wp_kses_post()` — for HTML content: <?php echo wp_kses_post( $content ); ?>
		 * `absint()`     — for integer attributes: style="grid-cols: <?php echo absint( $cols ); ?>"
		 * `esc_js()`     — for inline JS strings (rare in blocks, avoid).
		 *
		 * NEVER use: `echo $variable;` without escaping.
		 * NEVER use: `echo htmlspecialchars( $var );` — WordPress provides better functions.
		 * NEVER use: `{ }` in PHP template without escaping the variables inside.
		 */

		// Build wrapper class — use `get_block_wrapper_attributes()` for VIP compliance.
		// This automatically adds the block's className attribute and any other
		// editor-defined classes (like alignment, custom class from Advanced panel).
		$wrapper_attributes = get_block_wrapper_attributes(
			array(
				'class'        => sprintf( 'wp-gutenberg-masterclass-posts-grid columns-%d', $columns ),
				'data-columns' => $columns, // data-* attributes are auto-escaped by this function.
			)
		);

		// Use output buffering to keep PHP template readable.
		// Alternative: string concatenation, but ob_ is cleaner for HTML.
		ob_start();
		?>
		<div <?php echo wp_kses_post( $wrapper_attributes ); // `get_block_wrapper_attributes()` already escapes. ?>>
			<?php
			while ( $posts_query->have_posts() ) :
				$posts_query->the_post();
				?>
				<article class="posts-grid__item">
					<?php if ( has_post_thumbnail() ) : ?>
						<div class="posts-grid__thumbnail">
							<a href="<?php the_permalink(); // `the_permalink()` is already escaped. ?>">
								<?php
								// `the_post_thumbnail()` outputs escaped HTML. Size 'medium' is ideal for grids.
								the_post_thumbnail( 'medium', array( 'loading' => 'lazy' ) );
								?>
							</a>
						</div>
					<?php endif; ?>

					<div class="posts-grid__content">
						<h3 class="posts-grid__title">
							<a href="<?php the_permalink(); ?>">
								<?php the_title(); // `the_title()` escapes output automatically. ?>
							</a>
						</h3>

						<?php if ( $show_date ) : ?>
							<time class="posts-grid__date" datetime="<?php echo esc_attr( get_the_date( 'c' ) ); ?>">
								<?php
								// `get_the_date()` returns unescaped — `esc_html()` required.
								echo esc_html( get_the_date() );
								?>
							</time>
						<?php endif; ?>

						<?php if ( $show_excerpt ) : ?>
							<div class="posts-grid__excerpt">
								<?php
								// `the_excerpt()` outputs escaped HTML (it calls wp_kses internally).
								the_excerpt();
								?>
							</div>
						<?php endif; ?>

						<a href="<?php the_permalink(); ?>" class="posts-grid__read-more">
							<?php esc_html_e( 'Read More', 'wp-gutenberg-masterclass' ); ?>
						</a>
					</div>
				</article>
			<?php endwhile; ?>
		</div>
		<?php
		// CRITICAL: Always call `wp_reset_postdata()` after a custom WP_Query loop.
		// Without this, `$post` global remains the last post in your loop — any
		// subsequent code (including other blocks!) will think IT is the current post.
		wp_reset_postdata();

		return ob_get_clean();
	}

	/**
	 * =========================================================================
	 * REST API ENDPOINT — GITHUB API PROXY
	 * =========================================================================
	 *
	 * Block 3 (GitHub Card) fetches data from api.github.com.
	 * We can NOT call api.github.com directly from the block editor JavaScript
	 * because of CORS (Cross-Origin Resource Sharing) restrictions.
	 *
	 * SOLUTION: Create a WordPress REST API proxy endpoint.
	 * The editor calls OUR endpoint (same origin = no CORS issue).
	 * Our PHP then calls GitHub's API (server-side = no CORS).
	 * We return the data to the editor.
	 *
	 * ADDED BENEFIT: We can cache the response with transients, add authentication,
	 * and control rate limiting — none of which are possible from client-side JS.
	 *
	 * @return void
	 */
	public function register_rest_routes(): void {
		register_rest_route(
			'wp-gutenberg-masterclass/v1',  // Namespace: plugin-slug/version.
			'/github-user/(?P<username>[a-z0-9_.-]+)',  // Route with named capture group.
			array(
				'methods'             => WP_REST_Server::READABLE, // = 'GET'
				'callback'            => array( $this, 'get_github_user' ),
				'permission_callback' => array( $this, 'rest_permission_check' ),
				'args'                => array(
					// Declare & validate route parameters — WordPress validates automatically.
					'username' => array(
						'required'          => true,
						'type'              => 'string',
						'sanitize_callback' => 'sanitize_text_field',
						'validate_callback' => static function ( string $param ): bool {
							// GitHub usernames: alphanumeric + hyphen, max 39 chars.
							return (bool) preg_match( '/^[a-z0-9]([a-z0-9-]{0,37}[a-z0-9])?$/i', $param );
						},
					),
				),
			)
		);
	}

	/**
	 * Permission check for the REST endpoint.
	 *
	 * WordPress VIP STANDARD #8: ALWAYS CHECK CAPABILITIES ON REST ENDPOINTS.
	 * Even read-only endpoints should verify the user is logged in if the data
	 * is not meant to be public.
	 *
	 * `edit_posts` = the user can edit posts (Author, Editor, Admin).
	 * This prevents unauthenticated visitors from querying our proxy endpoint.
	 *
	 * @return true|WP_Error
	 */
	public function rest_permission_check() {
		if ( ! current_user_can( 'edit_posts' ) ) {
			return new WP_Error(
				'rest_forbidden',
				__( 'You do not have permission to access this endpoint.', 'wp-gutenberg-masterclass' ),
				array( 'status' => 403 )
			);
		}
		return true;
	}

	/**
	 * Fetch a GitHub user profile and return it.
	 *
	 * CACHING STRATEGY: GitHub's API has rate limits (60 req/hour unauthenticated).
	 * We cache the response in a transient (WordPress's simple key-value cache with TTL).
	 *
	 * WordPress VIP STANDARD: On VIP, use `wp_cache_*` (object cache) instead of
	 * transients for performance, as transients fall back to DB on VIP.
	 * For simplicity here, we use transients — a common pattern on non-VIP sites.
	 *
	 * @param WP_REST_Request $request The full REST request object.
	 *
	 * @return WP_REST_Response|WP_Error
	 */
	public function get_github_user( WP_REST_Request $request ) {
		// `get_param()` returns the sanitized value (we declared sanitize_callback above).
		$username      = $request->get_param( 'username' );
		$transient_key = 'wgm_github_user_' . md5( strtolower( $username ) );

		// Check cache first. Transients return `false` on cache miss.
		$cached = get_transient( $transient_key );
		if ( false !== $cached ) {
			// Cache hit — return early. Massive performance win.
			return new WP_REST_Response( $cached, 200 );
		}

		/**
		 * `wp_remote_get()` is the WordPress-blessed way to make HTTP requests.
		 * NEVER use `file_get_contents()` or `curl` directly — WordPress VIP blocks them.
		 * `wp_remote_get()` respects the WP HTTP API, timeout settings, and VIP proxies.
		 * `wp_safe_remote_get()` is a wrapper around `wp_remote_get()` that provides additional security checks.
		 */
		$api_url  = 'https://api.github.com/users/' . rawurlencode( $username );
		$response = wp_safe_remote_get(
			$api_url,
			array(
				'timeout' => 10, // Seconds. VIP recommends 5–10 for external APIs.
				'headers' => array(
					'Accept'     => 'application/vnd.github.v3+json',
					'User-Agent' => 'WordPress/' . get_bloginfo( 'version' ) . '; ' . get_bloginfo( 'url' ),
					// TIP: Add `Authorization: token ghp_xxx` here to increase rate limits to 5000/hr.
				),
			)
		);

		// Check for WP HTTP errors (network failure, timeout, etc.).
		if ( is_wp_error( $response ) ) {
			return new WP_Error(
				'github_api_error',
				$response->get_error_message(),
				array( 'status' => 502 ) // 502 Bad Gateway — upstream failed.
			);
		}

		$status_code = wp_remote_retrieve_response_code( $response );
		$body        = wp_remote_retrieve_body( $response );

		// GitHub returns 404 for unknown users.
		if ( 404 === $status_code ) {
			return new WP_Error(
				'github_user_not_found',
				__( 'GitHub user not found.', 'wp-gutenberg-masterclass' ),
				array( 'status' => 404 )
			);
		}

		// Any other non-200 status is unexpected.
		if ( 200 !== $status_code ) {
			return new WP_Error(
				'github_api_unexpected',
				__( 'Unexpected response from GitHub API.', 'wp-gutenberg-masterclass' ),
				array( 'status' => 502 )
			);
		}

		// `wp_json_decode()` — NOT `json_decode()` directly (VIP standard).
		// Actually, WordPress uses `json_decode()` internally, but always check for null.
		$data = json_decode( $body, true );

		if ( ! is_array( $data ) ) {
			return new WP_Error(
				'github_api_parse_error',
				__( 'Could not parse GitHub API response.', 'wp-gutenberg-masterclass' ),
				array( 'status' => 500 )
			);
		}

		/**
		 * WordPress VIP STANDARD #9: WHITELIST DATA BEFORE CACHING/RETURNING
		 * =========================================================================
		 * Don't cache or return the raw API response. GitHub's response has 30+
		 * fields — many irrelevant. Extract only what you need:
		 * 1. Reduces data transferred to the editor.
		 * 2. Prevents accidentally exposing sensitive fields.
		 * 3. Makes the contract explicit: if GitHub changes their API, only update here.
		 */
		$safe_data = array(
			'login'        => sanitize_text_field( $data['login'] ?? '' ),
			'name'         => sanitize_text_field( $data['name'] ?? '' ),
			'bio'          => sanitize_textarea_field( $data['bio'] ?? '' ),
			'avatar_url'   => esc_url_raw( $data['avatar_url'] ?? '' ),
			'html_url'     => esc_url_raw( $data['html_url'] ?? '' ),
			'followers'    => absint( $data['followers'] ?? 0 ),
			'following'    => absint( $data['following'] ?? 0 ),
			'public_repos' => absint( $data['public_repos'] ?? 0 ),
			'location'     => sanitize_text_field( $data['location'] ?? '' ),
			'blog'         => esc_url_raw( $data['blog'] ?? '' ),
		);

		// Cache for 1 hour. Adjust based on how fresh you need data.
		// TIP: Use `DAY_IN_SECONDS` for rarely-changing data, `HOUR_IN_SECONDS` for this.
		set_transient( $transient_key, $safe_data, HOUR_IN_SECONDS );

		return new WP_REST_Response( $safe_data, 200 );
	}
}

/**
 * =========================================================================
 * BOOTSTRAP — START THE PLUGIN
 * =========================================================================
 *
 * Boot the plugin on the `plugins_loaded` hook.
 *
 * WHY `plugins_loaded` and NOT direct code at the bottom of the file?
 * - `plugins_loaded` fires after ALL plugins are loaded — so we can safely
 *   interact with other plugins' code (e.g., WooCommerce, ACF).
 * - If we called `register_hooks()` directly (outside a hook), some WordPress
 *   functions might not be available yet (e.g., `get_locale()` for i18n).
 *
 * WHY NOT just call `new WP_Gutenberg_Masterclass()` here?
 * - The singleton pattern ensures it can't be double-instantiated.
 * - Separating instantiation from hooking makes testing easier.
 *
 * WHY an anonymous function instead of a named function?
 * - Avoids polluting the global function namespace with a one-off callback.
 * - The closure captures nothing (no `use`), so it's essentially static.
 */
add_action(
	'plugins_loaded',
	static function (): void {
		WP_Gutenberg_Masterclass::instance()->register_hooks();
	}
);
