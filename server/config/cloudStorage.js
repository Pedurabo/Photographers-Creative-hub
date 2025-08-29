const { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const path = require('path');
const fs = require('fs-extra');

class CloudStorageManager {
  constructor() {
    this.storageType = process.env.STORAGE_TYPE || 'local'; // 's3', 'azure', 'firebase', 'local'
    this.s3Client = null;
    this.bucketName = process.env.AWS_S3_BUCKET || 'photographers-hub-storage';
    
    this.initializeStorage();
  }

  initializeStorage() {
    switch (this.storageType) {
      case 's3':
        this.initializeS3();
        break;
      case 'azure':
        this.initializeAzure();
        break;
      case 'firebase':
        this.initializeFirebase();
        break;
      case 'local':
      default:
        this.initializeLocal();
        break;
    }
  }

  initializeS3() {
    if (process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY) {
      this.s3Client = new S3Client({
        region: process.env.AWS_REGION || 'us-east-1',
        credentials: {
          accessKeyId: process.env.AWS_ACCESS_KEY_ID,
          secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
        },
      });
      console.log('✅ AWS S3 storage initialized');
    } else {
      console.log('⚠️ AWS credentials not found, falling back to local storage');
      this.storageType = 'local';
      this.initializeLocal();
    }
  }

  initializeAzure() {
    // Azure Blob Storage implementation would go here
    console.log('⚠️ Azure Blob Storage not implemented, falling back to local storage');
    this.storageType = 'local';
    this.initializeLocal();
  }

  initializeFirebase() {
    // Firebase Storage implementation would go here
    console.log('⚠️ Firebase Storage not implemented, falling back to local storage');
    this.storageType = 'local';
    this.initializeLocal();
  }

  initializeLocal() {
    const uploadDir = path.join(__dirname, '../uploads');
    fs.ensureDirSync(uploadDir);
    console.log('✅ Local storage initialized');
  }

  async uploadFile(file, folder = 'uploads') {
    try {
      const fileName = `${Date.now()}-${file.originalname}`;
      const filePath = `${folder}/${fileName}`;

      switch (this.storageType) {
        case 's3':
          return await this.uploadToS3(file, filePath);
        case 'azure':
          return await this.uploadToAzure(file, filePath);
        case 'firebase':
          return await this.uploadToFirebase(file, filePath);
        case 'local':
        default:
          return await this.uploadToLocal(file, filePath);
      }
    } catch (error) {
      console.error('Upload error:', error);
      throw new Error(`File upload failed: ${error.message}`);
    }
  }

  async uploadToS3(file, filePath) {
    const command = new PutObjectCommand({
      Bucket: this.bucketName,
      Key: filePath,
      Body: file.buffer,
      ContentType: file.mimetype,
      Metadata: {
        originalName: file.originalname,
        size: file.size.toString(),
      },
    });

    await this.s3Client.send(command);
    
    return {
      fileName: path.basename(filePath),
      originalName: file.originalname,
      filePath: filePath,
      fileSize: file.size,
      fileType: file.mimetype,
      url: `https://${this.bucketName}.s3.amazonaws.com/${filePath}`,
      storageType: 's3'
    };
  }

  async uploadToLocal(file, filePath) {
    try {
      const fullPath = path.join(__dirname, '..', filePath);
      console.log(`📁 Uploading file to: ${fullPath}`);
      console.log(`📄 File buffer size: ${file.buffer ? file.buffer.length : 'undefined'}`);
      
      await fs.ensureDir(path.dirname(fullPath));
      await fs.writeFile(fullPath, file.buffer);
      
      // Verify file was written
      const stats = await fs.stat(fullPath);
      console.log(`✅ File written successfully: ${stats.size} bytes`);
      
      return {
        fileName: path.basename(filePath),
        originalName: file.originalname,
        filePath: filePath,
        fileSize: file.size,
        fileType: file.mimetype,
        url: `/${filePath}`,
        storageType: 'local'
      };
    } catch (error) {
      console.error(`❌ Upload to local failed: ${error.message}`);
      throw error;
    }
  }

  async uploadToAzure(file, filePath) {
    // Azure implementation would go here
    throw new Error('Azure Blob Storage not implemented');
  }

  async uploadToFirebase(file, filePath) {
    // Firebase implementation would go here
    throw new Error('Firebase Storage not implemented');
  }

  async getFileUrl(filePath, expiresIn = 3600) {
    try {
      switch (this.storageType) {
        case 's3':
          return await this.getS3SignedUrl(filePath, expiresIn);
        case 'azure':
          return await this.getAzureSignedUrl(filePath, expiresIn);
        case 'firebase':
          return await this.getFirebaseSignedUrl(filePath, expiresIn);
        case 'local':
        default:
          // Return the full path for local storage
          return `/${filePath}`;
      }
    } catch (error) {
      console.error('Get file URL error:', error);
      return null;
    }
  }

  async getS3SignedUrl(filePath, expiresIn) {
    const command = new GetObjectCommand({
      Bucket: this.bucketName,
      Key: filePath,
    });

    return await getSignedUrl(this.s3Client, command, { expiresIn });
  }

  async getAzureSignedUrl(filePath, expiresIn) {
    // Azure implementation would go here
    throw new Error('Azure Blob Storage not implemented');
  }

  async getFirebaseSignedUrl(filePath, expiresIn) {
    // Firebase implementation would go here
    throw new Error('Firebase Storage not implemented');
  }

  async deleteFile(filePath) {
    try {
      switch (this.storageType) {
        case 's3':
          return await this.deleteFromS3(filePath);
        case 'azure':
          return await this.deleteFromAzure(filePath);
        case 'firebase':
          return await this.deleteFromFirebase(filePath);
        case 'local':
        default:
          return await this.deleteFromLocal(filePath);
      }
    } catch (error) {
      console.error('Delete file error:', error);
      throw new Error(`File deletion failed: ${error.message}`);
    }
  }

  async deleteFromS3(filePath) {
    const command = new DeleteObjectCommand({
      Bucket: this.bucketName,
      Key: filePath,
    });

    await this.s3Client.send(command);
    return true;
  }

  async deleteFromLocal(filePath) {
    const fullPath = path.join(__dirname, '..', filePath);
    if (await fs.pathExists(fullPath)) {
      await fs.remove(fullPath);
    }
    return true;
  }

  async deleteFromAzure(filePath) {
    // Azure implementation would go here
    throw new Error('Azure Blob Storage not implemented');
  }

  async deleteFromFirebase(filePath) {
    // Firebase implementation would go here
    throw new Error('Firebase Storage not implemented');
  }

  getStorageInfo() {
    return {
      type: this.storageType,
      bucket: this.bucketName,
      region: process.env.AWS_REGION || 'us-east-1'
    };
  }
}

module.exports = new CloudStorageManager();
