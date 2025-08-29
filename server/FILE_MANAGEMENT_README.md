# File Management System - Photographers Creative Hub

## Overview

The File Management System provides comprehensive file handling capabilities including cloud storage integration, image processing, optimization, and advanced file operations. This system supports multiple cloud storage providers and includes sophisticated image processing features.

## Features

### 🏗️ Cloud Storage Integration
- **AWS S3**: Full S3 integration with signed URLs
- **Azure Blob Storage**: Ready for Azure implementation
- **Firebase Storage**: Ready for Firebase implementation
- **Local Storage**: Fallback local file system storage
- **Automatic Fallback**: Graceful degradation to local storage

### 🖼️ Image Processing & Optimization
- **Format Support**: JPEG, PNG, WebP, GIF, BMP, TIFF
- **Image Validation**: Size, format, and dimension validation
- **Resize & Crop**: Automatic resizing with aspect ratio preservation
- **Quality Optimization**: Configurable quality settings per format
- **Thumbnail Generation**: Automatic thumbnail creation
- **Watermarking**: Text watermarking with customizable options
- **Metadata Extraction**: EXIF and image metadata handling

### 📁 File Operations
- **Upload Management**: Multi-file uploads with progress tracking
- **File Validation**: Comprehensive file type and size validation
- **Storage Statistics**: Usage tracking and analytics
- **File Search**: Advanced file searching capabilities
- **Folder Management**: Create, delete, and organize folders

## Architecture

```
server/
├── config/
│   └── cloudStorage.js          # Cloud storage configuration
├── services/
│   ├── fileManager.js           # Main file management service
│   └── imageProcessor.js        # Image processing service
└── index.js                     # API endpoints integration
```

## Configuration

### Environment Variables

Copy `config.env.example` to `.env` and configure:

```bash
# Storage Configuration
STORAGE_TYPE=local              # local, s3, azure, firebase
AWS_ACCESS_KEY_ID=your-key      # For S3
AWS_SECRET_ACCESS_KEY=your-key  # For S3
AWS_REGION=us-east-1           # For S3
AWS_S3_BUCKET=your-bucket      # For S3

# Image Processing
MAX_FILE_SIZE=52428800         # 50MB
JPEG_QUALITY=85               # JPEG quality (1-100)
PNG_QUALITY=90                # PNG quality (1-100)
WEBP_QUALITY=80               # WebP quality (1-100)
THUMBNAIL_SIZE=300            # Thumbnail size in pixels
```

## API Endpoints

### File Upload
```http
POST /api/uploads
Content-Type: multipart/form-data

Parameters:
- files: File array (max 10)
- projectId: Project ID
- processImage: true/false
- generateThumbnail: true/false
- resize: true/false
- width: Resize width
- height: Resize height
- quality: Image quality (1-100)
- format: auto/jpeg/png/webp
- addWatermark: true/false
- watermarkText: Watermark text
```

### File Management
```http
GET /api/file-management/storage-info
GET /api/file-management/stats
POST /api/file-management/process-image
POST /api/file-management/validate-image
GET /api/file-management/supported-formats
DELETE /api/file-management/delete/:filePath
GET /api/file-management/file-info/:filePath
```

## Usage Examples

### Basic File Upload
```javascript
const formData = new FormData();
formData.append('files', file);
formData.append('projectId', '1');
formData.append('processImage', 'true');
formData.append('generateThumbnail', 'true');

const response = await fetch('/api/uploads', {
  method: 'POST',
  headers: {
    'Authorization': 'Bearer your-token'
  },
  body: formData
});
```

### Advanced Image Processing
```javascript
const formData = new FormData();
formData.append('files', imageFile);
formData.append('projectId', '1');
formData.append('resize', 'true');
formData.append('width', '1920');
formData.append('height', '1080');
formData.append('quality', '90');
formData.append('format', 'webp');
formData.append('addWatermark', 'true');
formData.append('watermarkText', 'Photographers Creative Hub');

const response = await fetch('/api/uploads', {
  method: 'POST',
  headers: {
    'Authorization': 'Bearer your-token'
  },
  body: formData
});
```

### Image Validation
```javascript
const formData = new FormData();
formData.append('file', imageFile);

const response = await fetch('/api/file-management/validate-image', {
  method: 'POST',
  headers: {
    'Authorization': 'Bearer your-token'
  },
  body: formData
});

const result = await response.json();
console.log('Validation result:', result.validation);
```

## Cloud Storage Setup

### AWS S3 Setup
1. Create an S3 bucket
2. Configure CORS for your bucket
3. Create IAM user with S3 permissions
4. Set environment variables:
   ```bash
   STORAGE_TYPE=s3
   AWS_ACCESS_KEY_ID=your-access-key
   AWS_SECRET_ACCESS_KEY=your-secret-key
   AWS_REGION=us-east-1
   AWS_S3_BUCKET=your-bucket-name
   ```

### Azure Blob Storage Setup
1. Create Azure Storage Account
2. Create Blob Container
3. Get access keys
4. Set environment variables:
   ```bash
   STORAGE_TYPE=azure
   AZURE_STORAGE_ACCOUNT=your-account
   AZURE_STORAGE_KEY=your-key
   AZURE_STORAGE_CONTAINER=your-container
   ```

### Firebase Storage Setup
1. Create Firebase project
2. Enable Storage
3. Generate service account key
4. Set environment variables:
   ```bash
   STORAGE_TYPE=firebase
   FIREBASE_PROJECT_ID=your-project-id
   FIREBASE_PRIVATE_KEY=your-private-key
   FIREBASE_CLIENT_EMAIL=your-client-email
   ```

## Image Processing Features

### Supported Formats
- **Input**: JPEG, PNG, GIF, BMP, TIFF, WebP
- **Output**: JPEG, PNG, WebP
- **Thumbnails**: JPEG format

### Processing Options
- **Resize**: Maintain aspect ratio, fit inside dimensions
- **Quality**: Format-specific quality settings
- **Optimization**: Automatic compression and optimization
- **Watermarking**: Text overlays with positioning options
- **Metadata**: EXIF data preservation and extraction

### Validation Rules
- **File Size**: Configurable maximum (default: 50MB)
- **Dimensions**: Configurable maximum (default: 8000x8000)
- **Format**: Whitelist of supported formats
- **Content**: Valid image file validation

## Error Handling

The system provides comprehensive error handling:

```javascript
// Upload response structure
{
  success: true/false,
  message: "Success/error message",
  uploads: [...], // Array of uploaded files
  errors: [...]   // Array of upload errors
}

// File record structure
{
  id: "uuid",
  fileName: "processed-filename.jpg",
  originalName: "original-filename.jpg",
  filePath: "uploads/filename.jpg",
  thumbnailPath: "uploads/thumbnails/thumb-filename.jpg",
  fileSize: 1234567,
  fileType: "image/jpeg",
  url: "https://storage-url/filename.jpg",
  storageType: "s3",
  uploadDate: "2024-01-01T00:00:00.000Z",
  metadata: {
    imageMetadata: {...},
    processingOptions: {...}
  }
}
```

## Performance Optimization

### Image Optimization
- **Progressive JPEG**: Faster loading for large images
- **WebP Conversion**: Smaller file sizes with good quality
- **Thumbnail Generation**: Optimized preview images
- **Lazy Loading**: On-demand image processing

### Storage Optimization
- **CDN Integration**: Cloud storage with CDN
- **Caching**: Browser and server-side caching
- **Compression**: Automatic file compression
- **Cleanup**: Automatic temporary file cleanup

## Security Features

- **File Type Validation**: Whitelist-based validation
- **Size Limits**: Configurable file size restrictions
- **Access Control**: User-based file access
- **Signed URLs**: Secure file access for cloud storage
- **Rate Limiting**: API rate limiting protection

## Monitoring & Analytics

### Storage Statistics
```javascript
// Get storage stats
const stats = await fetch('/api/file-management/stats');
const result = await stats.json();

// Response includes:
{
  storageType: "s3",
  bucket: "bucket-name",
  region: "us-east-1",
  totalFiles: 1234,
  totalSize: 1234567890,
  lastUpdated: "2024-01-01T00:00:00.000Z"
}
```

### File Analytics
- Upload counts and sizes
- Storage usage by user/project
- Processing statistics
- Error rates and types

## Troubleshooting

### Common Issues

1. **Port Conflicts**: Kill existing Node.js processes
   ```bash
   taskkill /f /im node.exe
   ```

2. **File Upload Failures**: Check file size and format limits

3. **Cloud Storage Errors**: Verify credentials and permissions

4. **Image Processing Errors**: Check image format support

### Debug Mode
Enable debug logging by setting:
```bash
NODE_ENV=development
DEBUG=file-manager:*
```

## Future Enhancements

- **Video Processing**: Video upload and processing
- **Batch Operations**: Bulk file operations
- **Advanced Watermarking**: Image watermarking
- **AI Enhancement**: AI-powered image optimization
- **Real-time Processing**: WebSocket-based progress updates
- **Advanced Search**: AI-powered image search
- **Backup & Recovery**: Automated backup systems

## Contributing

1. Follow the existing code structure
2. Add comprehensive error handling
3. Include unit tests for new features
4. Update documentation for API changes
5. Test with multiple file types and sizes

## License

This file management system is part of the Photographers Creative Hub project.
