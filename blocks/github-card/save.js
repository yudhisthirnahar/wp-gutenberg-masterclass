/**
 * GitHub Profile Card — Save Function
 *
 * =========================================================================
 * THE HYBRID PATTERN: Static Save from Cached API Data
 * =========================================================================
 *
 * This save() function renders the card using `cachedData` — an attribute
 * that was populated by the editor's useEffect (see edit.js).
 *
 * WHAT GETS STORED IN THE DATABASE:
 * WordPress stores the block like this in post_content:
 *
 * ```html
 * <!-- wp:wp-gutenberg-masterclass/github-card
 *   {
 *     "username": "torvalds",
 *     "showBio": true,
 *     "showStats": true,
 *     "showLocation": true,
 *     "cachedData": {
 *       "login": "torvalds",
 *       "name": "Linus Torvalds",
 *       "bio": "Nothing to see here...",
 *       "avatar_url": "https://avatars.githubusercontent.com/...",
 *       ...
 *     }
 *   }
 * -->
 * <div class="wp-block-wp-gutenberg-masterclass-github-card github-card">
 *   ... rendered HTML from save() ...
 * </div>
 * <!-- /wp:wp-gutenberg-masterclass/github-card -->
 * ```
 *
 * The save() function uses `cachedData` from the block comment JSON
 * to produce the HTML between the `<!-- wp:... -->` comments.
 *
 * FRONTEND BENEFIT:
 * - Zero JavaScript on the frontend (no fetch, no React).
 * - The HTML is fully static — works even with JS disabled.
 * - Can be cached by any HTML cache layer.
 *
 * TRADE-OFF:
 * - If the GitHub profile changes, the post must be re-saved.
 *
 * NOTE ON NULL SAVE:
 * If `cachedData` is null (user hasn't loaded a profile), we return null.
 * WordPress will not render anything for the block in that case.
 * The block comment is still stored, so the editor shows the idle state.
 */

import { useBlockProps } from '@wordpress/block-editor';
import { __ } from '@wordpress/i18n';

/**
 * @param {Object} props
 * @param {Object} props.attributes
 */
export default function save( { attributes } ) {
	const { cachedData, showBio, showStats, showLocation } = attributes;

	// If no data has been fetched, render nothing on the frontend.
	// This is a valid save() return — WordPress handles null gracefully.
	if ( ! cachedData ) {
		return null;
	}

	const blockProps = useBlockProps.save( { className: 'github-card' } );

	return (
		<div { ...blockProps }>
			<div className="github-card__profile">
				<div className="github-card__header">
					{ /**
					 * NOTE ON IMAGE SECURITY IN save():
					 * `cachedData.avatar_url` was sanitized by `esc_url_raw()` in PHP
					 * before being stored. So it's safe to use here.
					 *
					 * In save(), React auto-escapes string props — `src` is escaped
					 * by React's JSX transformation. So you get double protection.
					 *
					 * STILL: Only use URLs that come from trusted sources (WordPress API,
					 * your own backend) in save(). Never trust raw user input.
					 */ }
					<img
						className="github-card__avatar"
						src={ cachedData.avatar_url }
						alt={ `${ cachedData.login }'s GitHub avatar` }
						width="80"
						height="80"
						loading="lazy"
					/>
					<div className="github-card__identity">
						{ cachedData.name && (
							<h3 className="github-card__name">
								{ cachedData.name }
							</h3>
						) }
						<a
							className="github-card__login"
							href={ cachedData.html_url }
							target="_blank"
							rel="noopener noreferrer"
						>
							@{ cachedData.login }
						</a>
					</div>
				</div>

				{ showBio && cachedData.bio && (
					<p className="github-card__bio">{ cachedData.bio }</p>
				) }

				{ showLocation && cachedData.location && (
					<p className="github-card__location">
						<span aria-hidden="true">📍</span>{ ' ' }
						{ cachedData.location }
					</p>
				) }

				{ showStats && (
					<div className="github-card__stats">
						<div className="github-card__stat">
							<span className="github-card__stat-value">
								{ cachedData.public_repos.toLocaleString() }
							</span>
							<span className="github-card__stat-label">
								Repositories
							</span>
						</div>
						<div className="github-card__stat">
							<span className="github-card__stat-value">
								{ cachedData.followers.toLocaleString() }
							</span>
							<span className="github-card__stat-label">
								Followers
							</span>
						</div>
						<div className="github-card__stat">
							<span className="github-card__stat-value">
								{ cachedData.following.toLocaleString() }
							</span>
							<span className="github-card__stat-label">
								Following
							</span>
						</div>
					</div>
				) }

				{ cachedData.blog && (
					<a
						className="github-card__website"
						href={ cachedData.blog }
						target="_blank"
						rel="noopener noreferrer"
					>
						{ cachedData.blog }
					</a>
				) }
			</div>
		</div>
	);
}
