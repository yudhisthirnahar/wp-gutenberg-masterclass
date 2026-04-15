import { useBlockProps, RichText } from '@wordpress/block-editor';

// VIP Standard: The save function runs when the post is published. It should contain ONLY
// purely semantic HTML and React components provided by @wordpress/block-editor. 
// Do NOT introduce arbitrary data loops or unsafe innerHTML parsing here.
export default function Save( { attributes } ) {
	const { mediaUrl, mediaAlt, title, description } = attributes;

	const blockProps = useBlockProps.save( {
		className: 'media-card-block',
	} );

	return (
		<div { ...blockProps }>
			{ mediaUrl && (
				<div className="media-card__image-container">
					{ /* 
						Always make sure the 'alt' attribute is correctly provided to images. 
						Accessibility is a core requirement for WordPress VIP standard. 
					*/ }
					<img src={ mediaUrl } alt={ mediaAlt } />
				</div>
			) }
			
			<div className="media-card__content">
				<RichText.Content
					tagName="h3"
					className="media-card__title"
					value={ title }
				/>
				<RichText.Content
					tagName="p"
					className="media-card__description"
					value={ description }
				/>
			</div>
		</div>
	);
}
