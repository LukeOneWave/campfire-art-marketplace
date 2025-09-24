# Campfire Image Upload and Storage System

## Overview

The Campfire app features a comprehensive image upload and storage system designed for artists and art buyers. The system provides secure, optimized, and user-friendly image handling for both artwork portfolios and profile pictures.

## Architecture

### Backend Components

#### 1. Multer Middleware (`server/src/middleware/upload.ts`)
- **File Validation**: Supports JPEG, PNG, WebP, and SVG formats
- **Size Limits**: 10MB for artwork, 2MB for profile images
- **Processing**: Automatic image compression and multiple size generation
- **Temporary Storage**: Uses local disk storage before cloud upload
- **Error Handling**: Comprehensive error handling for upload failures

#### 2. Cloudinary Integration (`server/src/utils/cloudinary.ts`)
- **Cloud Storage**: Secure image storage with CDN delivery
- **Automatic Optimization**: Format conversion, quality optimization
- **Multiple Sizes**: Generates thumbnail, medium, large, and original versions
- **Transformations**: On-the-fly image transformations
- **Signed URLs**: Direct upload capabilities for frontend

#### 3. Upload Routes (`server/src/routes/upload.ts`)
- **POST /api/upload/artwork/:artworkId** - Upload artwork images
- **POST /api/upload/profile** - Upload profile pictures
- **POST /api/upload/signed-url** - Generate signed upload URLs
- **DELETE /api/upload/:publicId** - Delete uploaded images
- **GET /api/upload/stats** - Get upload statistics

### Frontend Components

#### 1. ImageUpload Component (`client/src/components/ui/ImageUpload.tsx`)
- **Drag & Drop Interface**: Intuitive file selection
- **Progress Indicators**: Real-time upload progress
- **File Validation**: Client-side file validation
- **Preview Generation**: Instant image previews
- **Multiple Variants**: Supports artwork and profile upload modes

#### 2. ArtworkUpload Component (`client/src/components/features/artwork/ArtworkUpload.tsx`)
- **Multi-step Process**: Images → Details workflow
- **Metadata Form**: Title, description, price, categories, tags
- **Image Management**: Add, remove, reorder images
- **Validation**: Form validation with error handling
- **Auto-suggestions**: Category-based tag suggestions

#### 3. ProfileImageUpload Component (`client/src/components/features/profile/ProfileImageUpload.tsx`)
- **Image Cropping**: Circular crop tool with rotation
- **Live Preview**: Multiple size previews
- **Quality Options**: Compression settings
- **Instant Updates**: Real-time profile updates

#### 4. Image Gallery (`client/src/components/ui/ImageGallery.tsx`)
- **Responsive Grid**: Configurable columns and aspect ratios
- **Lazy Loading**: Performance-optimized image loading
- **Virtualization**: Handles large image collections
- **Interactive Elements**: Hover effects, like/share buttons

#### 5. Image Viewer (`client/src/components/ui/ImageViewer.tsx`)
- **Full-screen Modal**: Immersive viewing experience
- **Zoom & Pan**: Mouse and touch gesture support
- **Navigation**: Keyboard shortcuts and arrow navigation
- **Image Controls**: Rotation, download, sharing options
- **Info Panel**: Detailed image information

## Features

### Performance Optimizations

1. **Lazy Loading**: Images load only when visible
2. **Compression**: Automatic client-side and server-side compression
3. **Multiple Formats**: WebP with JPEG fallbacks
4. **Responsive Images**: Different sizes for different screen resolutions
5. **CDN Delivery**: Fast global content delivery via Cloudinary

### Security Features

1. **File Validation**: MIME type and file size validation
2. **Virus Scanning**: Placeholder for virus scanning integration
3. **Rate Limiting**: Upload frequency limits
4. **Authentication**: JWT-based access control
5. **Signed URLs**: Secure direct uploads

### User Experience

1. **Progress Indicators**: Real-time upload progress
2. **Error Handling**: Clear error messages and recovery options
3. **Batch Uploads**: Multiple file selection and upload
4. **Image Editing**: Basic crop, rotate, and filter tools
5. **Preview System**: Multiple size previews

## Installation and Setup

### Prerequisites

1. Node.js (v14 or higher)
2. MongoDB database
3. Cloudinary account

### Environment Variables

Copy and configure the environment variables:

```bash
# In server/.env
CLOUDINARY_CLOUD_NAME=your-cloudinary-cloud-name
CLOUDINARY_API_KEY=your-cloudinary-api-key
CLOUDINARY_API_SECRET=your-cloudinary-api-secret

# Image processing settings
IMAGE_QUALITY=85
THUMBNAIL_SIZE=300
PROFILE_IMAGE_SIZE=400
MAX_FILE_SIZE=10485760
MAX_PROFILE_FILE_SIZE=2097152
```

### Dependencies

The system uses the following key dependencies:

**Backend:**
- `multer`: File upload handling
- `cloudinary`: Cloud image storage
- `sharp`: Server-side image processing
- `jimp`: Image manipulation

**Frontend:**
- `react-dropzone`: Drag and drop interface
- `react-image-crop`: Image cropping functionality
- `react-window`: Virtualization for large galleries
- `framer-motion`: Animations and transitions

## Usage Examples

### Basic Artwork Upload

```tsx
import ArtworkUpload from '../components/features/artwork/ArtworkUpload'

function CreateArtworkPage() {
  const handleSave = (data, images) => {
    // Save artwork with images
    console.log('Artwork data:', data)
    console.log('Images:', images)
  }

  return (
    <ArtworkUpload
      onSave={handleSave}
      onCancel={() => navigate('/dashboard')}
    />
  )
}
```

### Profile Image Update

```tsx
import ProfileImageUpload from '../components/features/profile/ProfileImageUpload'

function ProfileSettings() {
  const handleUploadComplete = (imageUrls) => {
    // Update user profile
    updateUserProfile({ profileImage: imageUrls.original })
  }

  return (
    <ProfileImageUpload
      currentImage={user.profileImage}
      onUploadComplete={handleUploadComplete}
    />
  )
}
```

### Image Gallery Display

```tsx
import ImageGallery from '../components/ui/ImageGallery'
import ImageViewer from '../components/ui/ImageViewer'

function ArtworkGallery({ artworks }) {
  const [viewerOpen, setViewerOpen] = useState(false)
  const [currentIndex, setCurrentIndex] = useState(0)

  const images = artworks.map(artwork => ({
    id: artwork._id,
    url: artwork.images[0],
    title: artwork.title,
    artist: { name: artwork.artist.name }
  }))

  return (
    <>
      <ImageGallery
        images={images}
        onImageClick={(image, index) => {
          setCurrentIndex(index)
          setViewerOpen(true)
        }}
      />

      <ImageViewer
        images={images}
        currentIndex={currentIndex}
        isOpen={viewerOpen}
        onClose={() => setViewerOpen(false)}
        onIndexChange={setCurrentIndex}
      />
    </>
  )
}
```

## API Endpoints

### Upload Artwork Images
```http
POST /api/upload/artwork/:artworkId
Content-Type: multipart/form-data
Authorization: Bearer <token>

Body: FormData with 'images' field containing files
```

### Upload Profile Image
```http
POST /api/upload/profile
Content-Type: multipart/form-data
Authorization: Bearer <token>

Body: FormData with 'image' field containing file
```

### Get Signed Upload URL
```http
POST /api/upload/signed-url
Content-Type: application/json
Authorization: Bearer <token>

{
  "uploadType": "artwork" | "profile",
  "artworkId": "optional-artwork-id"
}
```

### Delete Image
```http
DELETE /api/upload/:publicId
Content-Type: application/json
Authorization: Bearer <token>

{
  "imageType": "artwork" | "profile"
}
```

## Image Processing Pipeline

### 1. Client-side Processing
- File validation (type, size)
- Optional compression
- Thumbnail generation
- Crop/rotate operations

### 2. Server-side Processing
- Security validation
- Multiple size generation (thumbnail, medium, large)
- Format optimization
- EXIF data removal

### 3. Cloud Storage
- Upload to Cloudinary
- Automatic format selection
- CDN distribution
- Backup and redundancy

## Performance Metrics

The system is optimized for:

- **Upload Speed**: Parallel processing, compression
- **Load Time**: Lazy loading, CDN delivery
- **Storage Efficiency**: Multiple format support, compression
- **Bandwidth Usage**: Responsive images, WebP format

## Error Handling

The system handles various error scenarios:

- **Network Issues**: Retry mechanisms, offline support
- **File Validation Errors**: Clear error messages
- **Upload Failures**: Graceful degradation
- **Storage Limits**: Quota management

## Security Considerations

- **File Type Validation**: Prevent malicious uploads
- **Size Limits**: Prevent abuse
- **Rate Limiting**: Prevent spam
- **Authentication**: Secure access control
- **Content Scanning**: Optional virus/content moderation

## Future Enhancements

Planned improvements include:

1. **AI-Powered Features**: Auto-tagging, content moderation
2. **Advanced Editing**: Filters, color adjustments
3. **Batch Operations**: Mass upload/management tools
4. **Analytics**: Upload statistics, performance metrics
5. **Integration**: Social media sharing, print services

## Troubleshooting

### Common Issues

1. **Upload Fails**: Check file size, format, network connection
2. **Images Not Loading**: Verify Cloudinary configuration
3. **Slow Performance**: Enable compression, check network
4. **Error Messages**: Check console logs, API responses

### Debug Mode

Enable debug logging by setting:
```bash
NODE_ENV=development
DEBUG=campfire:upload
```

## Support

For issues or questions:
1. Check the error logs
2. Verify environment configuration
3. Test with smaller files
4. Contact support with error details

---

## License

This image system is part of the Campfire application and follows the same license terms.