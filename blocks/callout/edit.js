/**
 * Callout Block — Edit Component
 *
 * =========================================================================
 * WHAT THIS FILE IS
 * =========================================================================
 * This is a React component that renders INSIDE the block editor (Gutenberg).
 * It defines what the AUTHOR sees while editing. The author's changes update
 * `attributes` via `setAttributes()`, which are then passed to `save()` to
 * produce the stored HTML.
 *
 * Think of it like: Edit() is the form, save() is the output.
 *
 * =========================================================================
 * REACT IN GUTENBERG — KEY MENTAL MODEL
 * =========================================================================
 *
 * DATA FLOW (strictly one-way, top-down):
 *
 *   WordPress Store (Redux-like)
 *        │
 *        │  `attributes` object (from block.json schema, populated from DB)
 *        ↓
 *   Edit( { attributes, setAttributes, clientId, isSelected, ... } )
 *        │
 *        │  User changes something → component calls setAttributes({ key: value })
 *        ↓
 *   WordPress Store updates → re-renders Edit with new attributes
 *        │
 *        │  On save: save( { attributes } ) → stored HTML in DB
 *        ↓
 *   Frontend HTML
 *
 * KEY INSIGHT: `attributes` is READ-ONLY in your component. To change it,
 * call `setAttributes({ key: newValue })`. This is identical to how Redux
 * works — state is immutable, you dispatch actions to update it.
 *
 * `setAttributes` is a stable reference (won't change between renders),
 * so it's safe to include in `useCallback` dependency arrays.
 */

/**
 * WordPress dependencies — always import from @wordpress/* packages.
 */
import { __ } from '@wordpress/i18n';
import {
	useBlockProps, // Hook that adds required block wrapper attributes.
	RichText, // Contenteditable component with formatting toolbar.
	InspectorControls, // Renders into the right sidebar "Settings" panel.
	BlockControls, // Renders into the block toolbar (top of block).
} from '@wordpress/block-editor';
import {
	PanelBody, // Collapsible sidebar panel container.
	SelectControl, // <select> dropdown.
	ToggleControl, // On/off toggle switch.
	ToolbarGroup, // Groups toolbar buttons together.
	ToolbarButton, // Individual toolbar button.
	// TIP: Icon from @wordpress/components renders any Dashicon or custom SVG:
	// import { Icon, starFilled } from '@wordpress/icons';
	// → <Icon icon={ starFilled } />
} from '@wordpress/components';
import { useCallback } from '@wordpress/element';
// TIP: Add `useState` here when you need editor-only UI state (not saved to DB).
// import { useState, useCallback } from '@wordpress/element';

/**
 * =========================================================================
 * ICON MAP — Maps calloutType → emoji/icon string
 * =========================================================================
 * Defined OUTSIDE the component. This is a React performance best practice.
 *
 * WHY OUTSIDE THE COMPONENT?
 * Objects and arrays defined INSIDE a component are re-created on every render.
 * If you pass them as props or use them in `useEffect`/`useCallback` deps,
 * they'll trigger unnecessary re-renders or effect runs.
 *
 * RULE: Constants and static data → define outside the component.
 *       Dynamic data (computed from props/state) → compute inside, memoize if expensive.
 */
const CALLOUT_ICONS = {
	info: 'ℹ️',
	warning: '⚠️',
	success: '✅',
	error: '❌',
};

const CALLOUT_LABELS = {
	info: __('Info', 'wp-gutenberg-masterclass'),
	warning: __('Warning', 'wp-gutenberg-masterclass'),
	success: __('Success', 'wp-gutenberg-masterclass'),
	error: __('Error', 'wp-gutenberg-masterclass'),
};

/**
 * =========================================================================
 * THE EDIT COMPONENT
 * =========================================================================
 *
 * Gutenberg calls this with a `props` object. We destructure the props we need.
 *
 * PROPS REFERENCE:
 *   attributes      → Current attribute values (from block.json schema + DB).
 *   setAttributes   → Function to update attributes. Merge-updates (like setState).
 *                     Call: setAttributes({ key: value })
 *                     Multiple keys: setAttributes({ key1: v1, key2: v2 })
 *   clientId        → Unique ID for this block instance in the current editor session.
 *                     NOT saved to DB. Useful for aria-* or DOM manipulation.
 *   isSelected      → Boolean: is the block currently focused/selected?
 *                     Use to show/hide editor-only UI.
 *   context         → Data passed down from parent blocks (via `usesContext`).
 *
 * @param {Object} props - Block props from Gutenberg.
 * @returns {JSX.Element}
 */
export default function Edit({ attributes, setAttributes }) {
	// NOTE: Other available props (destructure only what you actually use):
	//   clientId   → Unique ID for this block instance in the editor session.
	//                Use for: aria-controls, DOM queries, InnerBlocks focus.
	//   isSelected → true when the block is actively focused/clicked.
	//                Use for: showing/hiding editor-only UI on selection.
	/**
	 * Destructure attributes for cleaner JSX below.
	 *
	 * WHY DESTRUCTURE?
	 * `attributes.calloutType` everywhere is verbose. Destructuring makes the
	 * component body readable. But keep destructuring at the TOP of the component,
	 * not inside loops or conditions (React hooks rule applies to destructuring too
	 * for consistency, though destructuring itself isn't a hook).
	 */
	const { calloutType, title, content, showIcon, iconPosition } = attributes;

	/**
	 * =========================================================================
	 * useBlockProps — REQUIRED FOR EVERY EDIT COMPONENT
	 * =========================================================================
	 *
	 * `useBlockProps()` is a REQUIRED hook. It returns props that MUST be spread
	 * onto the block's outermost DOM element. It adds:
	 *   - `data-block` attribute (block clientId for editor targeting)
	 *   - `tabIndex`
	 *   - `role`
	 *   - Block alignment classes
	 *   - Custom className from the Advanced panel
	 *   - Padding/margin/color values from block supports
	 *   - Any `className` you pass gets merged in
	 *
	 * CRITICAL MISTAKE TO AVOID:
	 * ❌ <div className="callout">  ← Missing block wrapper props = block won't work!
	 * ✅ <div {...blockProps}>      ← Correct.
	 *
	 * You can ADD your own className and it will be merged:
	 *   useBlockProps({ className: 'my-class' })
	 *   → Produces: { className: 'wp-block-... my-class', ... }
	 */
	const blockProps = useBlockProps({
		className: `callout callout--${calloutType} callout--icon-${iconPosition}`,
	});

	/**
	 * =========================================================================
	 * useCallback — MEMOIZE EVENT HANDLERS
	 * =========================================================================
	 *
	 * `useCallback( fn, deps )` returns a memoized function that only changes
	 * if one of the `deps` changes. This prevents child components from
	 * re-rendering when the parent re-renders (if you pass the callback as a prop).
	 *
	 * FOR GUTENBERG BLOCKS: `setAttributes` is stable (same reference always),
	 * so handlers using only `setAttributes` can use `[]` as deps.
	 *
	 * WHEN TO USE useCallback:
	 * ✅ When passing handlers to child components (especially memoized ones).
	 * ✅ When the handler is in a useEffect dependency array.
	 * ❌ NOT needed for simple inline event handlers on native DOM elements
	 *    where re-creation is cheap and there are no child component re-renders.
	 *
	 * COMMON MISTAKE: Putting a handler value that uses state into useCallback
	 * but forgetting to add that state to deps → stale closure bug.
	 */
	const onChangeType = useCallback(
		(newType) => setAttributes({ calloutType: newType }),
		[setAttributes] // setAttributes is stable, but include it for correctness.
	);

	const onChangeTitle = useCallback(
		(newTitle) => setAttributes({ title: newTitle }),
		[setAttributes]
	);

	const onChangeContent = useCallback(
		(newContent) => setAttributes({ content: newContent }),
		[setAttributes]
	);

	/**
	 * =========================================================================
	 * useState — LOCAL (EDITOR-ONLY) STATE
	 * =========================================================================
	 *
	 * `useState` is for UI state that does NOT need to be saved to the database.
	 * Examples: "is this dropdown open?", "which tab is active in the sidebar?".
	 *
	 * RULE: Ask yourself: "Does the visitor need this state?"
	 * YES → use `attributes` (saved to DB via setAttributes).
	 * NO  → use `useState` (editor-only, lost on page reload).
	 *
	 * EXAMPLE PATTERN for a "preview frontend" toggle (not needed here, shown for reference):
	 *   const [ isPreviewing, setIsPreviewing ] = useState( false );
	 *   // Then in JSX: { isPreviewing ? <FrontendPreview /> : <EditorUI /> }
	 *   // Add a ToolbarButton with onClick={ () => setIsPreviewing( v => !v ) }
	 *
	 * NOTE: `useState` is from @wordpress/element (which re-exports React).
	 * Always prefer @wordpress/element over importing directly from 'react'.
	 */

	return (
		<>
			{ /**
			 * =====================================================================
			 * BlockControls — TOOLBAR AT THE TOP OF THE BLOCK
			 * =====================================================================
			 * `<BlockControls>` renders its children into the BLOCK TOOLBAR —
			 * the floating bar that appears above the block when it's selected.
			 *
			 * Use it for: alignment, transformations, quick actions.
			 * ONLY renders when the block is selected (Gutenberg handles this).
			 *
			 * `group="block"` → aligns to the block toolbar's "block" group.
			 * Default group is suitable for most use cases.
			 */ }
			<BlockControls group="block">
				<ToolbarGroup>
					{ /**
					 * Toolbar buttons for switching callout type quickly.
					 * Note: `isActive` prop highlights the currently active button.
					 */ }
					{Object.entries(CALLOUT_LABELS).map(
						([type, label]) => (
							<ToolbarButton
								key={type}
								label={label}
								title={label}
								isActive={calloutType === type}
								onClick={() => onChangeType(type)}
							>
								{CALLOUT_ICONS[type]}
							</ToolbarButton>
						)
					)}
				</ToolbarGroup>
			</BlockControls>

			{ /**
			 * =====================================================================
			 * InspectorControls — THE RIGHT SIDEBAR PANEL
			 * =====================================================================
			 * `<InspectorControls>` renders into the "Settings" sidebar on the right.
			 * It's always visible when the block is selected (not just on hover).
			 *
			 * GROUP OPTIONS (pass as `group` prop to InspectorControls):
			 *   (no group)   → "Settings" tab (default) — your custom controls go here.
			 *   "color"      → "Styles" tab, Color section.
			 *   "typography" → "Styles" tab, Typography section.
			 *   "dimensions" → "Styles" tab, Dimensions section.
			 *   "border"     → "Styles" tab, Border section.
			 *   "advanced"   → "Advanced" tab (for power users).
			 *
			 * TIP: Put controls that change the block's MEANING/CONTENT in Settings.
			 *      Put styling controls in the appropriate Styles sub-group.
			 */ }
			<InspectorControls>
				<PanelBody
					title={__(
						'Callout Settings',
						'wp-gutenberg-masterclass'
					)}
					initialOpen={true} // Panel starts expanded. Set false to collapse.
				>
					{ /**
					 * SelectControl → A <select> dropdown.
					 *
					 * `value`    → Currently selected value (controlled component).
					 * `options`  → Array of { label, value } objects.
					 * `onChange` → Called with the new VALUE string (not event!).
					 *
					 * This is a CONTROLLED component: the displayed value always
					 * matches `calloutType` from attributes. No internal state needed.
					 */ }
					<SelectControl
						label={__(
							'Callout Type',
							'wp-gutenberg-masterclass'
						)}
						value={calloutType}
						options={[
							{
								label: __('Info', 'wp-gutenberg-masterclass'),
								value: 'info',
							},
							{
								label: __(
									'Warning',
									'wp-gutenberg-masterclass'
								),
								value: 'warning',
							},
							{
								label: __(
									'Success',
									'wp-gutenberg-masterclass'
								),
								value: 'success',
							},
							{
								label: __(
									'Error',
									'wp-gutenberg-masterclass'
								),
								value: 'error',
							},
						]}
						onChange={onChangeType}
						help={__(
							'Changes the visual style and icon of the callout.',
							'wp-gutenberg-masterclass'
						)}
					/>

					{ /**
					 * ToggleControl → An on/off switch.
					 * `checked` → the boolean value (controlled).
					 * `onChange` → called with the new boolean value.
					 */ }
					<ToggleControl
						label={__('Show Icon', 'wp-gutenberg-masterclass')}
						checked={showIcon}
						onChange={(newValue) =>
							setAttributes({ showIcon: newValue })
						}
						help={
							showIcon
								? __(
									'Icon is visible.',
									'wp-gutenberg-masterclass'
								)
								: __(
									'Icon is hidden.',
									'wp-gutenberg-masterclass'
								)
						}
					/>

					{ /**
					 * Conditional rendering in JSX.
					 * Only show iconPosition control if showIcon is true.
					 * This is a React pattern: show controls that only make sense
					 * when a dependent setting is enabled.
					 */ }
					{showIcon && (
						<SelectControl
							label={__(
								'Icon Position',
								'wp-gutenberg-masterclass'
							)}
							value={iconPosition}
							options={[
								{
									label: __(
										'Left',
										'wp-gutenberg-masterclass'
									),
									value: 'left',
								},
								{
									label: __(
										'Top',
										'wp-gutenberg-masterclass'
									),
									value: 'top',
								},
							]}
							onChange={(newPos) =>
								setAttributes({ iconPosition: newPos })
							}
						/>
					)}
				</PanelBody>
			</InspectorControls>

			{ /**
			 * =====================================================================
			 * THE BLOCK CONTENT — WHAT RENDERS ON THE CANVAS
			 * =====================================================================
			 * This is the main editor UI. It must be wrapped in a single root element
			 * that has `{...blockProps}` spread onto it.
			 *
			 * JSX SYNTAX REMINDERS:
			 * - `className` not `class` (JSX vs HTML)
			 * - `htmlFor` not `for` on <label>
			 * - Self-closing tags must have `/>`  (e.g., <br />, not <br>)
			 * - Expressions go in `{ }` (e.g., `{ calloutType }`)
			 * - Fragments `<>...</>` let you return multiple root elements
			 *   without adding an extra DOM node
			 *
			 * ⚠️  The `{...blockProps}` spread is on the OUTER div.
			 *     There should be exactly ONE element with blockProps.
			 *     Spreading it on multiple elements will cause duplicate IDs/classes.
			 */ }
			<div {...blockProps}>
				{showIcon && (
					<span
						className="callout__icon"
						aria-hidden="true" // Decorative — screen readers skip it.
					>
						{CALLOUT_ICONS[calloutType]}
					</span>
				)}

				<div className="callout__body">
					{ /**
					 * =============================================================
					 * RichText — THE KEY COMPONENT FOR EDITABLE TEXT
					 * =============================================================
					 *
					 * `<RichText>` renders a contenteditable element with a
					 * formatting toolbar (bold, italic, links, etc.).
					 *
					 * IMPORTANT PROPS:
					 *
					 *   tagName     → The HTML element to render (default: 'div').
					 *                 'h1'–'h6', 'p', 'li', 'span', etc.
					 *                 This MUST match the tag in save() — it affects
					 *                 block validation.
					 *
					 *   value       → The current HTML string value (controlled).
					 *                 Comes from `attributes.title`.
					 *
					 *   onChange    → Called with the new HTML string on every keystroke.
					 *                 Note: it's HTML, not plain text — may contain <strong>, etc.
					 *
					 *   placeholder → Greyed-out hint text (like HTML placeholder).
					 *                 Only shown in the editor, not saved to DB.
					 *
					 *   allowedFormats → Restrict which toolbar buttons appear.
					 *                    [] = plain text only (no bold, italic, etc.)
					 *                    Omit to allow all formats.
					 *
					 *   multiline   → Boolean. If true, Enter creates <p> or new lines.
					 *                 Default is false (Enter exits the field).
					 *
					 * COMMON MISTAKE: Using `<RichText>` without `tagName` and then
					 * using a different tag in `save()` → block validation error!
					 */ }
					<RichText
						tagName="h4"
						className="callout__title"
						value={title}
						onChange={onChangeTitle}
						placeholder={__(
							'Callout title…',
							'wp-gutenberg-masterclass'
						)}
						allowedFormats={[]} // Plain text title — no bold/italic needed.
					/>

					<RichText
						tagName="p"
						className="callout__content"
						value={content}
						onChange={onChangeContent}
						placeholder={__(
							'Write your callout message here…',
							'wp-gutenberg-masterclass'
						)}
						allowedFormats={[
							'core/bold',
							'core/italic',
							'core/link',
							'core/code',
						]}
						multiline={false}
					/>
				</div>
			</div>
		</>
	);
}
