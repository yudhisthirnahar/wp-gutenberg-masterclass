/**
 * Callout Block — Save Function
 *
 * =========================================================================
 * THE `save()` FUNCTION — GOLDEN RULES
 * =========================================================================
 *
 * 1. PURE FUNCTION: Given the same `attributes`, it MUST return the exact
 *    same HTML every single time. No exceptions.
 *
 * 2. NO HOOKS: No useState, no useEffect, no useRef, no useCallback.
 *    Hooks are for React lifecycle — save() has no lifecycle. It runs once
 *    at save time, not during a component lifecycle.
 *
 * 3. NO SIDE EFFECTS: No console.log, no fetch, no DOM manipulation.
 *
 * 4. USE `useBlockProps.save()` NOT `useBlockProps()`:
 *    The `save()` variant generates the static wrapper attributes for the
 *    stored HTML. It does NOT set up editor bindings (no click handlers, etc.).
 *
 * 5. MATCH TAGS WITH EDIT: If RichText uses `tagName="h4"` in edit.js,
 *    the save() must also use `tagName="h4"`. A mismatch = validation error.
 *
 * 6. MATCH CLASSNAMES: The className of any element in save() must match
 *    what's defined in block.json's `source: "html", selector:` fields.
 *    WordPress uses the selector to extract attributes FROM saved HTML on load.
 *
 * =========================================================================
 * HOW ATTRIBUTE SOURCING WORKS (important for understanding save())
 * =========================================================================
 *
 * In block.json:
 *   "title": { "type": "string", "source": "html", "selector": ".callout__title" }
 *
 * This means: when loading the block from saved HTML, WordPress will look
 * for `.callout__title` in the stored markup and use its inner HTML as the
 * `title` attribute value.
 *
 * So the save() MUST render the title inside an element with class `callout__title`.
 * If you rename the class → old posts lose their content! (Use deprecations API.)
 *
 * SOURCING OPTIONS:
 *   source: "html"      → Uses innerHTML of selector element (for RichText).
 *   source: "text"      → Uses textContent (strips tags).
 *   source: "attribute" → Uses an HTML attribute: { attribute: "href" }.
 *   source: "query"     → Returns an array (for repeatable items).
 *   source: "meta"      → Reads from post meta (deprecated pattern, avoid).
 *   (no source)         → Stored in block's JSON comment in post_content.
 *                         Most attributes use this — it's simpler and safer.
 */

import { useBlockProps, RichText } from '@wordpress/block-editor';

/**
 * Icon map — defined outside function for performance (same as in edit.js).
 * MUST be identical to CALLOUT_ICONS in edit.js or the icon will differ
 * between editor and frontend.
 */
const CALLOUT_ICONS = {
	info: 'ℹ️',
	warning: '⚠️',
	success: '✅',
	error: '❌',
};

/**
 * Save function.
 *
 * @param {Object} props          - Block props.
 * @param {Object} props.attributes - Block attributes from the editor.
 * @returns {JSX.Element} The HTML to store in the database.
 */
export default function save({ attributes }) {
	const { calloutType, title, content, showIcon, iconPosition } = attributes;

	/**
	 * `useBlockProps.save()` — the save-time equivalent of `useBlockProps()`.
	 * This adds the same className, data attributes, and inline styles as in edit,
	 * but without any editor-specific bindings.
	 *
	 * The `className` you pass MERGES with the auto-generated `wp-block-*` class.
	 * Do NOT add `wp-block-*` manually — it's auto-generated from the block name.
	 */
	const blockProps = useBlockProps.save({
		className: `callout callout--${calloutType} callout--icon-${iconPosition}`,
	});

	return (
		<div {...blockProps}>
			{showIcon && (
				<span className="callout__icon" aria-hidden="true">
					{CALLOUT_ICONS[calloutType]}
				</span>
			)}

			<div className="callout__body">
				{ /**
				 * `<RichText.Content>` — The save-time version of <RichText>.
				 *
				 * In save(), always use `<RichText.Content>` instead of `<RichText>`.
				 * It simply renders the stored HTML string without the editor machinery.
				 *
				 * Props must MATCH what edit.js uses:
				 *   - Same `tagName`
				 *   - Same `className` (must match block.json `selector`)
				 *   - `value` is the attribute value
				 *
				 * NEVER render RichText values with dangerouslySetInnerHTML directly —
				 * `<RichText.Content>` handles this safely.
				 */ }
				<RichText.Content
					tagName="h4"
					className="callout__title"
					value={title}
				/>

				<RichText.Content
					tagName="p"
					className="callout__content"
					value={content}
				/>
			</div>
		</div>
	);
}
