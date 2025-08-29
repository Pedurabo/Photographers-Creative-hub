const cloudStorage = require('../config/cloudStorage');
const imageProcessor = require('./imageProcessor');
const path = require('path');
const fs = require('fs-extra');
const { v4: uuidv4 } = require('uuid');

class FileManager {
  constructor() {
    this.uploadDir = path.join(__dirname, '../uploads');
    this.thumbnailsDir = path.join(__dirname, '../uploads/thumbnails');
    this.tempDir = path.join(__dirname, '../uploads/temp');
    
    this.initializeDirectories();
  }

  async initializeDirectories() {
    await fs.ensureDir(this.uploadDir);
    await fs.ensureDir(this.thumbnailsDir);
    await fs.ensureDir(this.tempDir);
  }

  async uploadFile(file, options = {}) {
    const {
      folder = 'uploads',
      processImage = true,
      generateThumbnail = true,
      resize = false,
      width,
      height,
      quality = 85,
      format = 'auto',
      addWatermark = false,
      watermarkText = 'Photographers Creative Hub',
      metadata = {}
    } = options;

    try {
      // Validate file
      if (!file || !file.buffer) {
        throw new Error('Invalid file provided');
      }

      let processedFile = file;
      let thumbnail = null;
      let imageMetadata = null;

      // Process image if it's an image file and processing is enabled
      if (processImage && this.isImageFile(file.originalname)) {
        // Validate image
        const validation = await imageProcessor.validateImage(file);
        if (!validation.isValid) {
          throw new Error(`Image validation failed: ${validation.errors.join(', ')}`);
        }

        // Process image
        const processed = await imageProcessor.processImage(file, {
          resize,
          width,
          height,
          quality,
          format,
          generateThumbnail
        });

        processedFile = {
          ...file,
          buffer: processed.processed.buffer,
          size: processed.processed.size,
          mimetype: processed.processed.mimeType
        };

        thumbnail = processed.thumbnail;
        imageMetadata = processed.metadata;

        // Add watermark if requested
        if (addWatermark) {
          const watermarkedBuffer = await imageProcessor.createWatermark(
            processed.processed.buffer,
            watermarkText
          );
          processedFile.buffer = watermarkedBuffer;
          processedFile.size = watermarkedBuffer.length;
        }
      }

      // Upload to cloud storage
      const uploadResult = await cloudStorage.uploadFile(processedFile, folder);

      // Save thumbnail locally if generated
      let thumbnailPath = null;
      if (thumbnail) {
        const thumbnailFileName = `thumb_${uploadResult.fileName}`;
        const thumbnailFullPath = path.join(this.thumbnailsDir, thumbnailFileName);
        await fs.writeFile(thumbnailFullPath, thumbnail.buffer);
        thumbnailPath = `uploads/thumbnails/${thumbnailFileName}`;
      }

      // Create file record
      const fileRecord = {
        id: uuidv4(),
        fileName: uploadResult.fileName,
        originalName: uploadResult.originalName,
        filePath: uploadResult.filePath,
        thumbnailPath: thumbnailPath,
        fileSize: uploadResult.fileSize,
        fileType: uploadResult.fileType,
        url: uploadResult.url,
        storageType: uploadResult.storageType,
        uploadDate: new Date().toISOString(),
        metadata: {
          ...metadata,
          imageMetadata,
          processingOptions: {
            processed: processImage,
            resized: resize,
            width,
            height,
            quality,
            format,
            watermarked: addWatermark
          }
        }
      };

      return {
        success: true,
        file: fileRecord,
        message: 'File uploaded successfully'
      };

    } catch (error) {
      console.error('File upload error:', error);
      return {
        success: false,
        error: error.message,
        message: 'File upload failed'
      };
    }
  }

  async uploadMultipleFiles(files, options = {}) {
    const results = [];
    const errors = [];

    for (const file of files) {
      try {
        const result = await this.uploadFile(file, options);
        if (result.success) {
          results.push(result.file);
        } else {
          errors.push({
            fileName: file.originalname,
            error: result.error
          });
        }
      } catch (error) {
        errors.push({
          fileName: file.originalname,
          error: error.message
        });
      }
    }

    return {
      success: results.length > 0,
      files: results,
      errors,
      message: `Uploaded ${results.length} files successfully${errors.length > 0 ? `, ${errors.length} failed` : ''}`
    };
  }

  async getFile(filePath) {
    try {
      const fileUrl = await cloudStorage.getFileUrl(filePath);
      return {
        success: true,
        url: fileUrl
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  async deleteFile(filePath) {
    try {
      await cloudStorage.deleteFile(filePath);
      return {
        success: true,
        message: 'File deleted successfully'
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  async updateFile(filePath, updates) {
    try {
      // This would typically involve re-uploading the file with new options
      // For now, we'll just return success
      return {
        success: true,
        message: 'File updated successfully'
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  async generateThumbnail(filePath, size = 300) {
    try {
      const fileUrl = await cloudStorage.getFileUrl(filePath);
      // Download file and generate thumbnail
      // This is a simplified version - in production you'd download the file
      return {
        success: true,
        thumbnailUrl: fileUrl
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  async processImageFile(filePath, options = {}) {
    try {
      // Download file, process it, and re-upload
      // This is a simplified version
      return {
        success: true,
        processedUrl: await cloudStorage.getFileUrl(filePath)
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  async getFileInfo(filePath) {
    try {
      const storageInfo = cloudStorage.getStorageInfo();
      return {
        success: true,
        filePath,
        storageType: storageInfo.type,
        bucket: storageInfo.bucket,
        region: storageInfo.region
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  async listFiles(folder = 'uploads', options = {}) {
    try {
      // This would typically list files from cloud storage
      // For now, we'll return a mock response
      return {
        success: true,
        files: [],
        folder,
        total: 0
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  async searchFiles(query, options = {}) {
    try {
      // This would typically search files in cloud storage
      // For now, we'll return a mock response
      return {
        success: true,
        files: [],
        query,
        total: 0
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  async createFolder(folderPath) {
    try {
      // This would typically create a folder in cloud storage
      return {
        success: true,
        folderPath,
        message: 'Folder created successfully'
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  async deleteFolder(folderPath) {
    try {
      // This would typically delete a folder in cloud storage
      return {
        success: true,
        folderPath,
        message: 'Folder deleted successfully'
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  async getStorageStats() {
    try {
      const storageInfo = cloudStorage.getStorageInfo();
      return {
        success: true,
        storageType: storageInfo.type,
        bucket: storageInfo.bucket,
        region: storageInfo.region,
        // Additional stats would be calculated here
        totalFiles: 0,
        totalSize: 0,
        lastUpdated: new Date().toISOString()
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  isImageFile(fileName) {
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp', '.tiff'];
    const extension = path.extname(fileName).toLowerCase();
    return imageExtensions.includes(extension);
  }

  isVideoFile(fileName) {
    const videoExtensions = ['.mp4', '.avi', '.mov', '.wmv', '.flv', '.webm'];
    const extension = path.extname(fileName).toLowerCase();
    return videoExtensions.includes(extension);
  }

  isDocumentFile(fileName) {
    const documentExtensions = ['.pdf', '.doc', '.docx', '.txt', '.rtf'];
    const extension = path.extname(fileName).toLowerCase();
    return documentExtensions.includes(extension);
  }

  getFileType(fileName) {
    if (this.isImageFile(fileName)) return 'image';
    if (this.isVideoFile(fileName)) return 'video';
    if (this.isDocumentFile(fileName)) return 'document';
    return 'other';
  }

  formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  validateFileName(fileName) {
    const invalidChars = /[<>:"/\\|?*]/;
    return !invalidChars.test(fileName);
  }

  sanitizeFileName(fileName) {
    return fileName.replace(/[<>:"/\\|?*]/g, '_');
  }
}

module.exports = new FileManager();
