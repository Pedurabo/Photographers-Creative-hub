<script>
  import { createEventDispatcher } from 'svelte';
  
  const dispatch = createEventDispatcher();
  
  export let file;
  export let serverPort = '3000';
  export let showMetadata = true;
  
  let imageUrl = '';
  let thumbnailUrl = '';
  let metadata = {};
  let isLoading = true;
  let hasError = false;
  
  // Load image preview and metadata
  async function loadPreview() {
    try {
      // Check if this is a real File object or mock data
      if (file instanceof File) {
        // Real File object
        imageUrl = URL.createObjectURL(file);
        metadata = {
          name: file.name,
          size: file.size,
          type: file.type,
          lastModified: new Date(file.lastModified).toLocaleString(),
          dimensions: await getImageDimensions(file)
        };
      } else {
        // Real uploaded file or mock data
        if (file.filePath) {
          // Real uploaded file from server
          const fullImageUrl = `http://localhost:${serverPort}/${file.filePath}`;
          
          // Test if the image exists before setting it
          const imageExists = await testImageExists(fullImageUrl);
          if (imageExists) {
            imageUrl = fullImageUrl;
            console.log(`✅ Image loaded successfully: ${fullImageUrl}`);
          } else {
            // Try to load the image directly as a fallback
            console.warn(`❌ HEAD request failed for: ${fullImageUrl}, trying direct load...`);
            // Set the image URL directly and let the browser handle it
            imageUrl = fullImageUrl;
            // We'll let the image element's onerror handle the fallback
          }
          
          // Check for thumbnail
          if (file.thumbnailPath) {
            const fullThumbnailUrl = `http://localhost:${serverPort}/${file.thumbnailPath}`;
            const thumbnailExists = await testImageExists(fullThumbnailUrl);
            if (thumbnailExists) {
              thumbnailUrl = fullThumbnailUrl;
              console.log(`✅ Thumbnail loaded successfully: ${fullThumbnailUrl}`);
            } else {
              console.warn(`❌ Thumbnail not found: ${fullThumbnailUrl}`);
            }
          }
        } else if (file.imageUrl) {
          // Mock data with imageUrl
          imageUrl = file.imageUrl;
        } else {
          // Fallback to placeholder
          imageUrl = createPlaceholderImage(file.fileName || file.name);
        }
        
        // Enhanced metadata from file management system
        metadata = {
          name: file.originalName || file.fileName || file.name,
          size: file.fileSize || file.size,
          type: file.fileType || file.type || 'image/jpeg',
          lastModified: new Date(file.uploadDate || file.lastModified).toLocaleString(),
          dimensions: file.metadata?.dimensions || { width: 1920, height: 1080 },
          storageType: file.storageType || 'local',
          url: file.url,
          thumbnailPath: file.thumbnailPath,
          // Additional metadata from file management system
          processed: file.metadata?.processed || false,
          optimized: file.metadata?.optimized || false,
          format: file.metadata?.format || 'original',
          quality: file.metadata?.quality,
          hasWatermark: file.metadata?.hasWatermark || false,
          compressionRatio: file.metadata?.compressionRatio,
          uploadDate: file.uploadDate || file.lastModified
        };
      }
      
      isLoading = false;
    } catch (error) {
      console.error('Error loading preview:', error);
      hasError = true;
      isLoading = false;
      // Create a placeholder for failed loads
      imageUrl = createPlaceholderImage(file.fileName || file.name, 'Failed to load');
    }
  }
  
  // Test if an image exists by trying to load it
  async function testImageExists(url) {
    try {
      const response = await fetch(url, { method: 'HEAD' });
      return response.ok;
    } catch (error) {
      console.warn(`Failed to check image existence for ${url}:`, error);
      return false;
    }
  }
  
  function createPlaceholderImage(fileName, status = 'Preview Available') {
    // Create a canvas-based placeholder image
    const canvas = document.createElement('canvas');
    canvas.width = 400;
    canvas.height = 300;
    const ctx = canvas.getContext('2d');
    
    // Background
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, 400, 300);
    
    // Border
    ctx.strokeStyle = '#4a90e2';
    ctx.lineWidth = 2;
    ctx.strokeRect(10, 10, 380, 280);
    
    // Icon
    ctx.fillStyle = '#4a90e2';
    ctx.font = '48px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('📷', 200, 120);
    
    // File name
    ctx.fillStyle = '#ffffff';
    ctx.font = '14px Arial';
    ctx.fillText(fileName || 'Image', 200, 180);
    
    // Status
    ctx.fillStyle = '#4a90e2';
    ctx.font = '12px Arial';
    ctx.fillText(status, 200, 200);
    
    return canvas.toDataURL();
  }
  
  async function getImageDimensions(file) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        resolve({ width: img.width, height: img.height });
      };
      img.onerror = () => {
        resolve({ width: 'Unknown', height: 'Unknown' });
      };
      img.src = URL.createObjectURL(file);
    });
  }
  
  function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }
  
  function getStorageTypeIcon(storageType) {
    switch (storageType) {
      case 's3': return '☁️';
      case 'azure': return '☁️';
      case 'firebase': return '🔥';
      default: return '💾';
    }
  }
  
  function getStorageTypeLabel(storageType) {
    switch (storageType) {
      case 's3': return 'AWS S3';
      case 'azure': return 'Azure Blob';
      case 'firebase': return 'Firebase Storage';
      default: return 'Local Storage';
    }
  }
  
  function handlePreviewClick() {
    dispatch('previewClick', { file, metadata });
  }
  
  function handleDownload() {
    dispatch('download', { file });
  }
  
  function handleDelete() {
    dispatch('delete', { file });
  }
  
  // Clean up object URL on component destroy
  import { onDestroy } from 'svelte';
  onDestroy(() => {
    if (imageUrl && imageUrl.startsWith('blob:')) {
      URL.revokeObjectURL(imageUrl);
    }
  });
  
  // Load preview when component mounts
  loadPreview();
</script>

<div class="file-preview">
  {#if isLoading}
    <div class="loading-state">
      <div class="loading-spinner"></div>
      <p>Loading preview...</p>
    </div>
  {:else if hasError}
    <div class="error-state">
      <div class="error-icon">⚠️</div>
      <p>Failed to load preview</p>
    </div>
  {:else}
    <div class="preview-container">
      <!-- Image Preview -->
      <div class="image-preview" on:click={handlePreviewClick}>
        <img src={thumbnailUrl || imageUrl} alt={file.name} />
        <div class="preview-overlay">
          <div class="preview-icon">👁️</div>
          <span>Click to view</span>
        </div>
        
        <!-- Storage Type Badge -->
        {#if metadata.storageType}
          <div class="storage-badge">
            {getStorageTypeIcon(metadata.storageType)} {getStorageTypeLabel(metadata.storageType)}
          </div>
        {/if}
        
        <!-- Processing Status Badges -->
        <div class="status-badges">
          {#if metadata.processed}
            <div class="status-badge processed">✓ Processed</div>
          {/if}
          {#if metadata.optimized}
            <div class="status-badge optimized">⚡ Optimized</div>
          {/if}
          {#if metadata.hasWatermark}
            <div class="status-badge watermark">💧 Watermarked</div>
          {/if}
        </div>
      </div>
      
      <!-- File Info -->
      <div class="file-info">
        <h4 class="file-name">{file.name}</h4>
        
        {#if showMetadata}
          <div class="metadata">
            <div class="metadata-item">
              <span class="label">Size:</span>
              <span class="value">{formatFileSize(metadata.size)}</span>
            </div>
            <div class="metadata-item">
              <span class="label">Type:</span>
              <span class="value">{metadata.type}</span>
            </div>
            {#if metadata.dimensions}
              <div class="metadata-item">
                <span class="label">Dimensions:</span>
                <span class="value">{metadata.dimensions.width} × {metadata.dimensions.height}</span>
              </div>
            {/if}
            <div class="metadata-item">
              <span class="label">Uploaded:</span>
              <span class="value">{metadata.lastModified}</span>
            </div>
            
            <!-- Enhanced metadata from file management system -->
            {#if metadata.format && metadata.format !== 'original'}
              <div class="metadata-item">
                <span class="label">Format:</span>
                <span class="value">{metadata.format.toUpperCase()}</span>
              </div>
            {/if}
            {#if metadata.quality}
              <div class="metadata-item">
                <span class="label">Quality:</span>
                <span class="value">{metadata.quality}%</span>
              </div>
            {/if}
            {#if metadata.compressionRatio}
              <div class="metadata-item">
                <span class="label">Compression:</span>
                <span class="value">{metadata.compressionRatio}%</span>
              </div>
            {/if}
            {#if metadata.storageType}
              <div class="metadata-item">
                <span class="label">Storage:</span>
                <span class="value">{getStorageTypeLabel(metadata.storageType)}</span>
              </div>
            {/if}
          </div>
        {/if}
      </div>
      
      <!-- Actions -->
      <div class="actions">
        <button class="action-button download" on:click={handleDownload}>
          📥 Download
        </button>
        <button class="action-button delete" on:click={handleDelete}>
          🗑️ Delete
        </button>
      </div>
    </div>
  {/if}
</div>

<style>
  .file-preview {
    background: var(--galaxy-dark);
    border-radius: 8px;
    overflow: hidden;
    border: 1px solid var(--galaxy-primary);
    transition: all 0.3s ease;
    max-width: 280px;
    min-height: 320px;
  }
  
  .file-preview:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 25px rgba(74, 144, 226, 0.2);
  }
  
  .loading-state,
  .error-state {
    padding: 40px 20px;
    text-align: center;
    color: var(--galaxy-text-dim);
  }
  
  .loading-spinner {
    width: 32px;
    height: 32px;
    border: 3px solid var(--galaxy-primary);
    border-top: 3px solid transparent;
    border-radius: 50%;
    animation: spin 1s linear infinite;
    margin: 0 auto 16px;
  }
  
  .error-icon {
    font-size: 32px;
    margin-bottom: 16px;
  }
  
  .preview-container {
    display: flex;
    flex-direction: column;
  }
  
  .image-preview {
    position: relative;
    cursor: pointer;
    overflow: hidden;
    aspect-ratio: 4/3;
    background: var(--galaxy-light);
    max-height: 200px;
  }
  
  .image-preview img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 0.3s ease;
  }
  
  .image-preview:hover img {
    transform: scale(1.05);
  }
  
  .preview-overlay {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.7);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    opacity: 0;
    transition: opacity 0.3s ease;
    color: white;
  }
  
  .image-preview:hover .preview-overlay {
    opacity: 1;
  }
  
  .preview-icon {
    font-size: 24px;
    margin-bottom: 8px;
  }
  
  .storage-badge {
    position: absolute;
    top: 8px;
    right: 8px;
    background: rgba(0, 0, 0, 0.8);
    color: white;
    padding: 4px 8px;
    border-radius: 4px;
    font-size: 10px;
    font-weight: 500;
  }
  
  .status-badges {
    position: absolute;
    bottom: 8px;
    left: 8px;
    display: flex;
    gap: 4px;
    flex-wrap: wrap;
  }
  
  .status-badge {
    padding: 2px 6px;
    border-radius: 4px;
    font-size: 10px;
    font-weight: 500;
    color: white;
  }
  
  .status-badge.processed {
    background: rgba(34, 197, 94, 0.8);
  }
  
  .status-badge.optimized {
    background: rgba(59, 130, 246, 0.8);
  }
  
  .status-badge.watermark {
    background: rgba(168, 85, 247, 0.8);
  }
  
  .file-info {
    padding: 12px;
  }
  
  .file-name {
    color: var(--galaxy-text);
    font-size: 14px;
    font-weight: 600;
    margin-bottom: 8px;
    word-break: break-word;
    line-height: 1.3;
  }
  
  .metadata {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  
  .metadata-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 11px;
    line-height: 1.2;
  }
  
  .label {
    color: var(--galaxy-text-dim);
    font-weight: 500;
  }
  
  .value {
    color: var(--galaxy-text);
  }
  
  .actions {
    display: flex;
    gap: 8px;
    padding: 12px;
    border-top: 1px solid var(--galaxy-light);
  }
  
  .action-button {
    flex: 1;
    padding: 6px 10px;
    border: none;
    border-radius: 4px;
    font-size: 11px;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.3s ease;
  }
  
  .action-button.download {
    background: var(--galaxy-primary);
    color: white;
  }
  
  .action-button.download:hover {
    background: var(--galaxy-accent);
  }
  
  .action-button.delete {
    background: rgba(239, 68, 68, 0.1);
    color: #ef4444;
  }
  
  .action-button.delete:hover {
    background: rgba(239, 68, 68, 0.2);
  }
  
  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
</style>
