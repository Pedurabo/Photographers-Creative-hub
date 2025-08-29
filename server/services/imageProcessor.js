const sharp = require('sharp');
const path = require('path');
const fs = require('fs-extra');

class ImageProcessor {
  constructor() {
    this.supportedFormats = ['jpeg', 'jpg', 'png', 'webp', 'gif', 'bmp', 'tiff', 'svg', 'ico', 'heic', 'heif', 'avif', 'raw', 'cr2', 'nef', 'arw', 'dng'];
    this.maxFileSize = 2 * 1024 * 1024 * 1024; // 2GB
    this.maxDimensions = { width: 16000, height: 16000 };
    this.qualitySettings = {
      jpeg: 85,
      png: 90,
      webp: 80
    };
  }

  async validateImage(file) {
    const errors = [];

    // Check file size
    if (file.size > this.maxFileSize) {
      errors.push(`File size ${(file.size / 1024 / 1024).toFixed(2)}MB exceeds maximum allowed size of ${(this.maxFileSize / 1024 / 1024).toFixed(2)}MB`);
    }

    // Check file type
    const fileExtension = path.extname(file.originalname).toLowerCase().substring(1);
    if (!this.supportedFormats.includes(fileExtension)) {
      errors.push(`File format .${fileExtension} is not supported. Supported formats: ${this.supportedFormats.join(', ')}`);
    }

    // Check if it's actually an image
    try {
      const metadata = await sharp(file.buffer).metadata();
      
      if (!metadata.width || !metadata.height) {
        errors.push('Invalid image file: unable to read dimensions');
      }

      // Check dimensions
      if (metadata.width > this.maxDimensions.width || metadata.height > this.maxDimensions.height) {
        errors.push(`Image dimensions ${metadata.width}x${metadata.height} exceed maximum allowed size of ${this.maxDimensions.width}x${this.maxDimensions.height}`);
      }

      return {
        isValid: errors.length === 0,
        errors,
        metadata: {
          width: metadata.width,
          height: metadata.height,
          format: metadata.format,
          size: metadata.size,
          hasAlpha: metadata.hasAlpha,
          hasProfile: metadata.hasProfile,
          isOpaque: metadata.isOpaque,
          orientation: metadata.orientation
        }
      };
    } catch (error) {
      errors.push(`Invalid image file: ${error.message}`);
      return {
        isValid: false,
        errors,
        metadata: null
      };
    }
  }

  async processImage(file, options = {}) {
    const {
      resize = false,
      width,
      height,
      quality = 85,
      format = 'auto',
      generateThumbnail = true,
      thumbnailSize = 300
    } = options;

    try {
      let processedImage = sharp(file.buffer);
      let thumbnail = null;

      // Resize if requested
      if (resize && (width || height)) {
        processedImage = processedImage.resize(width, height, {
          fit: 'inside',
          withoutEnlargement: true
        });
      }

      // Generate thumbnail
      if (generateThumbnail) {
        thumbnail = await sharp(file.buffer)
          .resize(thumbnailSize, thumbnailSize, {
            fit: 'cover',
            position: 'center'
          })
          .jpeg({ quality: 80 })
          .toBuffer();
      }

      // Determine output format
      let outputFormat = format;
      if (format === 'auto') {
        const fileExtension = path.extname(file.originalname).toLowerCase();
        outputFormat = fileExtension === '.png' ? 'png' : 'jpeg';
      }

      // Process image based on format
      let processedBuffer;
      let mimeType;

      switch (outputFormat.toLowerCase()) {
        case 'jpeg':
        case 'jpg':
          processedBuffer = await processedImage
            .jpeg({ quality, progressive: true })
            .toBuffer();
          mimeType = 'image/jpeg';
          break;
        case 'png':
          processedBuffer = await processedImage
            .png({ quality, progressive: true })
            .toBuffer();
          mimeType = 'image/png';
          break;
        case 'webp':
          processedBuffer = await processedImage
            .webp({ quality })
            .toBuffer();
          mimeType = 'image/webp';
          break;
        default:
          processedBuffer = await processedImage
            .jpeg({ quality, progressive: true })
            .toBuffer();
          mimeType = 'image/jpeg';
      }

      // Optimize the processed image
      const optimizedBuffer = await this.optimizeImage(processedBuffer, mimeType);

      return {
        original: {
          buffer: file.buffer,
          size: file.size,
          mimeType: file.mimetype
        },
        processed: {
          buffer: optimizedBuffer,
          size: optimizedBuffer.length,
          mimeType: mimeType,
          format: outputFormat
        },
        thumbnail: thumbnail ? {
          buffer: thumbnail,
          size: thumbnail.length,
          mimeType: 'image/jpeg'
        } : null,
        metadata: await sharp(optimizedBuffer).metadata()
      };

    } catch (error) {
      throw new Error(`Image processing failed: ${error.message}`);
    }
  }

  async optimizeImage(buffer, mimeType) {
    try {
      // Use sharp for optimization instead of imagemin
      let optimizedBuffer = buffer;
      
      if (mimeType === 'image/jpeg') {
        optimizedBuffer = await sharp(buffer)
          .jpeg({ quality: 85, progressive: true })
          .toBuffer();
      } else if (mimeType === 'image/png') {
        // PNG optimization with sharp
        optimizedBuffer = await sharp(buffer)
          .png({ 
            compressionLevel: 6,
            adaptiveFiltering: false
          })
          .toBuffer();
      } else if (mimeType === 'image/webp') {
        optimizedBuffer = await sharp(buffer)
          .webp({ quality: 80 })
          .toBuffer();
      }
      
      return optimizedBuffer;
    } catch (error) {
      console.warn('Image optimization failed, returning original:', error.message);
      return buffer;
    }
  }

  async generateMultipleFormats(file, formats = ['jpeg', 'webp']) {
    const results = {};

    for (const format of formats) {
      try {
        const processed = await this.processImage(file, { format });
        results[format] = {
          buffer: processed.processed.buffer,
          size: processed.processed.size,
          mimeType: processed.processed.mimeType
        };
      } catch (error) {
        console.warn(`Failed to generate ${format} format:`, error.message);
      }
    }

    return results;
  }

  async createWatermark(imageBuffer, watermarkText, options = {}) {
    const {
      position = 'bottom-right',
      opacity = 0.7,
      fontSize = 24,
      color = '#ffffff',
      backgroundColor = '#000000',
      padding = 10
    } = options;

    try {
      const watermarkSvg = `
        <svg width="200" height="50" xmlns="http://www.w3.org/2000/svg">
          <rect width="100%" height="100%" fill="${backgroundColor}" opacity="0.8"/>
          <text x="50%" y="50%" font-family="Arial, sans-serif" font-size="${fontSize}" 
                fill="${color}" text-anchor="middle" dominant-baseline="middle">
            ${watermarkText}
          </text>
        </svg>
      `;

      const watermarkBuffer = Buffer.from(watermarkSvg);

      let image = sharp(imageBuffer);
      const metadata = await image.metadata();

      // Calculate watermark position
      let gravity;
      switch (position) {
        case 'top-left':
          gravity = 'northwest';
          break;
        case 'top-right':
          gravity = 'northeast';
          break;
        case 'bottom-left':
          gravity = 'southwest';
          break;
        case 'bottom-right':
        default:
          gravity = 'southeast';
          break;
      }

      // Composite watermark onto image
      const watermarkedBuffer = await image
        .composite([{
          input: watermarkBuffer,
          gravity: gravity,
          top: padding,
          left: padding
        }])
        .jpeg({ quality: 90 })
        .toBuffer();

      return watermarkedBuffer;
    } catch (error) {
      throw new Error(`Watermark creation failed: ${error.message}`);
    }
  }

  async extractMetadata(buffer) {
    try {
      const metadata = await sharp(buffer).metadata();
      return {
        width: metadata.width,
        height: metadata.height,
        format: metadata.format,
        size: metadata.size,
        hasAlpha: metadata.hasAlpha,
        hasProfile: metadata.hasProfile,
        isOpaque: metadata.isOpaque,
        orientation: metadata.orientation,
        space: metadata.space,
        channels: metadata.channels,
        depth: metadata.depth,
        density: metadata.density
      };
    } catch (error) {
      throw new Error(`Metadata extraction failed: ${error.message}`);
    }
  }

  getSupportedFormats() {
    return this.supportedFormats;
  }

  getMaxFileSize() {
    return this.maxFileSize;
  }

  getMaxDimensions() {
    return this.maxDimensions;
  }
}

module.exports = new ImageProcessor();
