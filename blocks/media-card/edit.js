import { __ } from '@wordpress/i18n';
import { 
	useBlockProps, 
	RichText, 
	MediaUpload, 
	MediaUploadCheck 
} from '@wordpress/block-editor';
import { Button } from '@wordpress/components';

export default function Edit( { attributes, setAttributes } ) {
	const { mediaId, mediaUrl, mediaAlt, title, description } = attributes;

	const blockProps = useBlockProps( {
		className: 'media-card-block',
	} );

	// VIP Standard: Always provide a clear, localized fallback state.
	// We use `MediaUploadCheck` to ensure only users with the `upload_files` 
	// capability (or the relevant capability for the current context) are shown the uploader UI.
	// This prevents exposing functional UI elements to users who cannot use them.
	const onSelectMedia = ( media ) => {
		// VIP Standard: Validate incoming data from the media object before saving it.
		// Never blindly trust that the media object has all the keys you expect.
		if ( media && media.url ) {
			setAttributes( {
				mediaId: media.id,
				mediaUrl: media.url,
				mediaAlt: media.alt || __( 'Media Card Image', 'wp-gutenberg-masterclass' ),
			} );
		}
	};

	const removeMedia = () => {
		setAttributes( {
			mediaId: 0,
			mediaUrl: '',
			mediaAlt: '',
		} );
	};

	return (
		<div { ...blockProps }>
			<div className="media-card__image-container">
				{ ! mediaUrl ? (
					<MediaUploadCheck>
						<MediaUpload
							onSelect={ onSelectMedia }
							allowedTypes={ [ 'image' ] }
							value={ mediaId }
							render={ ( { open } ) => (
								<Button 
									variant="primary" 
									onClick={ open }
								>
									{ __( 'Upload or Select Media', 'wp-gutenberg-masterclass' ) }
								</Button>
							) }
						/>
					</MediaUploadCheck>
				) : (
					<div className="media-card__image-wrapper">
						<img src={ mediaUrl } alt={ mediaAlt } />
						
						{ /* Provide a way to change or remove the image inline. */ }
						<div className="media-card__image-actions">
							<MediaUploadCheck>
								<MediaUpload
									onSelect={ onSelectMedia }
									allowedTypes={ [ 'image' ] }
									value={ mediaId }
									render={ ( { open } ) => (
										<Button 
											variant="secondary" 
											onClick={ open }
										>
											{ __( 'Replace Image', 'wp-gutenberg-masterclass' ) }
										</Button>
									) }
								/>
							</MediaUploadCheck>
							<Button variant="link" isDestructive onClick={ removeMedia }>
								{ __( 'Remove Image', 'wp-gutenberg-masterclass' ) }
							</Button>
						</div>
					</div>
				) }
			</div>

			<div className="media-card__content">
				{ /* 
				   VIP Standard: Use RichText for safely editing inline content without falling into
				   contentEditable issues. DO NOT use raw <div contentEditable>! 
				*/ }
				<RichText
					tagName="h3"
					className="media-card__title"
					value={ title }
					onChange={ ( newTitle ) => setAttributes( { title: newTitle } ) }
					placeholder={ __( 'Enter Media Title...', 'wp-gutenberg-masterclass' ) }
				/>
				<RichText
					tagName="p"
					className="media-card__description"
					value={ description }
					onChange={ ( newDesc ) => setAttributes( { description: newDesc } ) }
					placeholder={ __( 'Add a descriptive text for this media card...', 'wp-gutenberg-masterclass' ) }
				/>
			</div>
		</div>
	);
}
