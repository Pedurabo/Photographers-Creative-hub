<script>
  import { createEventDispatcher } from 'svelte';
  
  const dispatch = createEventDispatcher();
  
  export let serverPort = '3000';
  export let uploadType = 'uploads'; // 'uploads', 'portfolio', 'shared-gallery'
  export let projects = [];
  export let userType = 'client';
  
  // Upload state
  let isDragOver = false;
  let selectedFiles = [];
  let uploadProgress = 0;
  let isUploading = false;
  let uploadError = '';
  
  // Advanced upload options
  let showAdvancedOptions = false;
  let processImage = true;
  let generateThumbnail = true;
  let resize = false;
  let width = 1920;
  let height = 1080;
  let quality = 85;
  let format = 'auto';
  let addWatermark = false;
  let watermarkText = 'Photographers Creative Hub';
  
  // File validation
  const allowedTypes = [
    'image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/tiff', 'image/bmp',
    'image/svg+xml', 'image/x-icon', 'image/heic', 'image/heif', 'image/avif',
    'image/raw', 'image/x-canon-cr2', 'image/x-nikon-nef', 'image/x-sony-arw', 'image/x-adobe-dng'
  ];
  const maxFileSize = 2 * 1024 * 1024 * 1024; // 2GB
  
  // Format options
  const formatOptions = [
    { value: 'auto', label: 'Auto (Original)' },
    { value: 'jpeg', label: 'JPEG' },
    { value: 'png', label: 'PNG' },
    { value: 'webp', label: 'WebP' },
    { value: 'gif', label: 'GIF' },
    { value: 'tiff', label: 'TIFF' },
    { value: 'bmp', label: 'BMP' },
    { value: 'svg', label: 'SVG' }
  ];
  
  function handleDragOver(event) {
    event.preventDefault();
    isDragOver = true;
  }
  
  function handleDragLeave(event) {
    event.preventDefault();
    isDragOver = false;
  }
  
  function handleDrop(event) {
    event.preventDefault();
    isDragOver = false;
    
    const files = Array.from(event.dataTransfer.files);
    validateAndAddFiles(files);
  }
  
  function handleFileSelect(event) {
    const files = Array.from(event.target.files);
    validateAndAddFiles(files);
  }
  
  function validateAndAddFiles(files) {
    const validFiles = files.filter(file => {
      if (!allowedTypes.includes(file.type)) {
        uploadError = `File type ${file.type} is not supported`;
        return false;
      }
      if (file.size > maxFileSize) {
        uploadError = `File ${file.name} is too large (max 2GB)`;
        return false;
      }
      return true;
    });
    
    if (validFiles.length > 0) {
      selectedFiles = [...selectedFiles, ...validFiles];
      uploadError = '';
      dispatch('filesSelected', { files: validFiles });
    }
  }
  
  function removeFile(index) {
    selectedFiles = selectedFiles.filter((_, i) => i !== index);
    dispatch('filesRemoved', { index });
  }
  
  async function uploadFiles() {
    if (selectedFiles.length === 0) return;
    
    isUploading = true;
    uploadProgress = 0;
    uploadError = '';
    
    try {
      const formData = new FormData();
      
      // Add files to form data
      selectedFiles.forEach(file => {
        formData.append('files', file);
      });
      
      // Add advanced processing options
      formData.append('processImage', processImage.toString());
      formData.append('generateThumbnail', generateThumbnail.toString());
      formData.append('resize', resize.toString());
      if (resize) {
        formData.append('width', width.toString());
        formData.append('height', height.toString());
      }
      formData.append('quality', quality.toString());
      formData.append('format', format);
      formData.append('addWatermark', addWatermark.toString());
      formData.append('watermarkText', watermarkText);
      
      // Determine endpoint and metadata based on upload type
      let endpoint = '/api/uploads';
      let authToken = 'mock-jwt-token-client';
      
      if (uploadType === 'portfolio') {
        endpoint = '/api/portfolio';
        authToken = 'mock-jwt-token-photographer';
        formData.append('title', 'Portfolio Item');
        formData.append('description', 'Portfolio item uploaded via Photographers Creative Hub');
        formData.append('category', 'general');
        formData.append('tags', 'portfolio,photography');
        formData.append('isPublic', 'true');
        formData.append('featured', 'false');
      } else if (uploadType === 'shared-gallery') {
        endpoint = '/api/shared-gallery';
        authToken = userType === 'client' ? 'mock-jwt-token-client' : 'mock-jwt-token-photographer';
        formData.append('projectId', projects.length > 0 ? projects[0].id.toString() : '1');
        formData.append('title', 'Shared Photo');
        formData.append('description', 'Photo shared via Photographers Creative Hub');
        formData.append('tags', 'shared,photography');
      } else {
        // Default uploads
        formData.append('projectId', projects.length > 0 ? projects[0].id.toString() : '1');
        formData.append('description', 'Uploaded via Photographers Creative Hub');
        formData.append('tags', 'uploaded,photography');
      }
      
      // Simulate upload progress
      const progressInterval = setInterval(() => {
        if (uploadProgress < 90) {
          uploadProgress += Math.random() * 10;
        }
      }, 200);
      
      // Upload to server
      const response = await fetch(`http://localhost:${serverPort}${endpoint}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${authToken}`
        },
        body: formData
      });
      
      clearInterval(progressInterval);
      uploadProgress = 100;
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Upload failed');
      }
      
      const result = await response.json();
      
      // Dispatch upload complete event with server response
      dispatch('uploadComplete', { 
        files: selectedFiles,
        serverResponse: result,
        uploadType: uploadType
      });
      
      selectedFiles = [];
      
    } catch (error) {
      uploadError = 'Upload failed: ' + error.message;
    } finally {
      isUploading = false;
    }
  }
  
  function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }
  
  function toggleAdvancedOptions() {
    showAdvancedOptions = !showAdvancedOptions;
  }
</script>

<div class="upload-template">
  <!-- Drag & Drop Zone -->
  <div 
    class="upload-zone {isDragOver ? 'drag-over' : ''}"
    on:dragover={handleDragOver}
    on:dragleave={handleDragLeave}
    on:drop={handleDrop}
  >
    <div class="upload-content">
      <div class="upload-icon">📁</div>
      <h3 class="upload-title">Drop files here or click to browse</h3>
              <p class="upload-subtitle">Supports: JPEG, PNG, GIF, WebP, TIFF, BMP, SVG, ICO, HEIC, HEIF, AVIF, RAW formats (max 2GB each)</p>
      
      <input 
        type="file" 
        multiple 
        accept="image/*"
        on:change={handleFileSelect}
        class="file-input"
        id="file-upload"
      />
      <label for="file-upload" class="browse-button">
        Browse Files
      </label>
    </div>
  </div>
  
  <!-- Error Display -->
  {#if uploadError}
    <div class="error-message">
      ⚠️ {uploadError}
    </div>
  {/if}
  
  <!-- Selected Files -->
  {#if selectedFiles.length > 0}
    <div class="selected-files">
      <h4>Selected Files ({selectedFiles.length})</h4>
      
      <div class="file-list">
        {#each selectedFiles as file, index}
          <div class="file-item">
            <div class="file-info">
              <div class="file-icon">📷</div>
              <div class="file-details">
                <div class="file-name">{file.name}</div>
                <div class="file-size">{formatFileSize(file.size)}</div>
                <div class="file-type">{file.type}</div>
              </div>
            </div>
            <button 
              class="remove-button"
              on:click={() => removeFile(index)}
              disabled={isUploading}
            >
              ✕
            </button>
          </div>
        {/each}
      </div>
      
      <!-- Advanced Options Toggle -->
      <div class="advanced-options-toggle">
        <button 
          class="toggle-button"
          on:click={toggleAdvancedOptions}
          disabled={isUploading}
        >
          {showAdvancedOptions ? '▼' : '▶'} Advanced Processing Options
        </button>
      </div>
      
      <!-- Advanced Processing Options -->
      {#if showAdvancedOptions}
        <div class="advanced-options">
          <div class="options-grid">
            <!-- Image Processing -->
            <div class="option-group">
              <h5>Image Processing</h5>
              <label class="checkbox-label">
                <input type="checkbox" bind:checked={processImage} disabled={isUploading}>
                <span class="checkmark"></span>
                Process & optimize images
              </label>
              <label class="checkbox-label">
                <input type="checkbox" bind:checked={generateThumbnail} disabled={isUploading}>
                <span class="checkmark"></span>
                Generate thumbnails
              </label>
            </div>
            
            <!-- Resize Options -->
            <div class="option-group">
              <h5>Resize Options</h5>
              <label class="checkbox-label">
                <input type="checkbox" bind:checked={resize} disabled={isUploading}>
                <span class="checkmark"></span>
                Resize images
              </label>
              {#if resize}
                <div class="resize-inputs">
                  <div class="input-group">
                    <label>Width:</label>
                    <input type="number" bind:value={width} min="100" max="8000" disabled={isUploading}>
                  </div>
                  <div class="input-group">
                    <label>Height:</label>
                    <input type="number" bind:value={height} min="100" max="8000" disabled={isUploading}>
                  </div>
                </div>
              {/if}
            </div>
            
            <!-- Quality & Format -->
            <div class="option-group">
              <h5>Quality & Format</h5>
              <div class="input-group">
                <label>Quality:</label>
                <input type="range" bind:value={quality} min="10" max="100" disabled={isUploading}>
                <span class="range-value">{quality}%</span>
              </div>
              <div class="input-group">
                <label>Format:</label>
                <select bind:value={format} disabled={isUploading}>
                  {#each formatOptions as option}
                    <option value={option.value}>{option.label}</option>
                  {/each}
                </select>
              </div>
            </div>
            
            <!-- Watermark -->
            <div class="option-group">
              <h5>Watermark</h5>
              <label class="checkbox-label">
                <input type="checkbox" bind:checked={addWatermark} disabled={isUploading}>
                <span class="checkmark"></span>
                Add watermark
              </label>
              {#if addWatermark}
                <div class="input-group">
                  <label>Watermark Text:</label>
                  <input type="text" bind:value={watermarkText} disabled={isUploading}>
                </div>
              {/if}
            </div>
          </div>
        </div>
      {/if}
      
      <!-- Upload Progress -->
      {#if isUploading}
        <div class="upload-progress">
          <div class="progress-bar">
            <div class="progress-fill" style="width: {uploadProgress}%"></div>
          </div>
          <div class="progress-text">{Math.round(uploadProgress)}%</div>
        </div>
      {/if}
      
      <!-- Upload Button -->
      <button 
        class="upload-button"
        on:click={uploadFiles}
        disabled={isUploading || selectedFiles.length === 0}
      >
        {#if isUploading}
          <span class="loading-spinner"></span>
          Uploading...
        {:else}
          Upload {selectedFiles.length} File{selectedFiles.length !== 1 ? 's' : ''}
        {/if}
      </button>
    </div>
  {/if}
</div>

<style>
  .upload-template {
    width: 100%;
    max-width: 800px;
    margin: 0 auto;
  }
  
  .upload-zone {
    border: 2px dashed var(--galaxy-primary);
    border-radius: 12px;
    padding: 40px 20px;
    text-align: center;
    background: var(--galaxy-dark);
    transition: all 0.3s ease;
    cursor: pointer;
    position: relative;
  }
  
  .upload-zone:hover {
    border-color: var(--galaxy-accent);
    background: var(--galaxy-light);
  }
  
  .upload-zone.drag-over {
    border-color: var(--galaxy-accent);
    background: var(--galaxy-primary);
    transform: scale(1.02);
  }
  
  .upload-content {
    pointer-events: none;
  }
  
  .upload-icon {
    font-size: 48px;
    margin-bottom: 16px;
  }
  
  .upload-title {
    color: var(--galaxy-text);
    font-size: 20px;
    font-weight: 600;
    margin-bottom: 8px;
  }
  
  .upload-subtitle {
    color: var(--galaxy-text-dim);
    font-size: 14px;
    margin-bottom: 20px;
  }
  
  .file-input {
    display: none;
  }
  
  .browse-button {
    display: inline-block;
    background: var(--galaxy-primary);
    color: white;
    padding: 12px 24px;
    border-radius: 8px;
    cursor: pointer;
    font-weight: 500;
    transition: all 0.3s ease;
    pointer-events: auto;
  }
  
  .browse-button:hover {
    background: var(--galaxy-accent);
    transform: translateY(-2px);
  }
  
  .error-message {
    background: rgba(239, 68, 68, 0.1);
    border: 1px solid rgba(239, 68, 68, 0.3);
    color: #ef4444;
    padding: 12px;
    border-radius: 8px;
    margin-top: 16px;
    text-align: center;
  }
  
  .selected-files {
    margin-top: 24px;
    background: var(--galaxy-dark);
    border-radius: 12px;
    padding: 20px;
  }
  
  .selected-files h4 {
    color: var(--galaxy-text);
    margin-bottom: 16px;
    font-size: 18px;
  }
  
  .file-list {
    space-y: 12px;
  }
  
  .file-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px;
    background: var(--galaxy-light);
    border-radius: 8px;
    margin-bottom: 8px;
  }
  
  .file-info {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  
  .file-icon {
    font-size: 24px;
  }
  
  .file-name {
    color: var(--galaxy-text);
    font-weight: 500;
    margin-bottom: 4px;
  }
  
  .file-size, .file-type {
    color: var(--galaxy-text-dim);
    font-size: 12px;
  }
  
  .remove-button {
    background: rgba(239, 68, 68, 0.1);
    color: #ef4444;
    border: none;
    border-radius: 4px;
    width: 32px;
    height: 32px;
    cursor: pointer;
    transition: all 0.3s ease;
  }
  
  .remove-button:hover {
    background: rgba(239, 68, 68, 0.2);
  }
  
  .remove-button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  
  .advanced-options-toggle {
    margin: 20px 0;
  }
  
  .toggle-button {
    background: none;
    border: none;
    color: var(--galaxy-accent);
    cursor: pointer;
    font-size: 14px;
    font-weight: 500;
    padding: 8px 0;
    transition: color 0.3s ease;
  }
  
  .toggle-button:hover:not(:disabled) {
    color: var(--galaxy-primary);
  }
  
  .toggle-button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  
  .advanced-options {
    background: var(--galaxy-light);
    border-radius: 8px;
    padding: 20px;
    margin-bottom: 20px;
  }
  
  .options-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
    gap: 20px;
  }
  
  .option-group {
    space-y: 12px;
  }
  
  .option-group h5 {
    color: var(--galaxy-text);
    font-size: 14px;
    font-weight: 600;
    margin-bottom: 8px;
  }
  
  .checkbox-label {
    display: flex;
    align-items: center;
    gap: 8px;
    cursor: pointer;
    font-size: 14px;
    color: var(--galaxy-text);
  }
  
  .checkbox-label input[type="checkbox"] {
    display: none;
  }
  
  .checkmark {
    width: 18px;
    height: 18px;
    border: 2px solid var(--galaxy-primary);
    border-radius: 4px;
    position: relative;
    transition: all 0.3s ease;
  }
  
  .checkbox-label input[type="checkbox"]:checked + .checkmark {
    background: var(--galaxy-primary);
  }
  
  .checkbox-label input[type="checkbox"]:checked + .checkmark::after {
    content: '✓';
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    color: white;
    font-size: 12px;
    font-weight: bold;
  }
  
  .resize-inputs {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
    margin-top: 8px;
  }
  
  .input-group {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  
  .input-group label {
    font-size: 12px;
    color: var(--galaxy-text-dim);
    font-weight: 500;
  }
  
  .input-group input,
  .input-group select {
    padding: 8px 12px;
    border: 1px solid var(--galaxy-primary);
    border-radius: 6px;
    background: var(--galaxy-dark);
    color: var(--galaxy-text);
    font-size: 14px;
  }
  
  .input-group input:focus,
  .input-group select:focus {
    outline: none;
    border-color: var(--galaxy-accent);
  }
  
  .input-group input[type="range"] {
    padding: 0;
    background: transparent;
    border: none;
  }
  
  .range-value {
    font-size: 12px;
    color: var(--galaxy-text-dim);
    text-align: center;
  }
  
  .upload-progress {
    margin: 20px 0;
  }
  
  .progress-bar {
    width: 100%;
    height: 8px;
    background: var(--galaxy-light);
    border-radius: 4px;
    overflow: hidden;
    margin-bottom: 8px;
  }
  
  .progress-fill {
    height: 100%;
    background: linear-gradient(90deg, var(--galaxy-primary), var(--galaxy-accent));
    transition: width 0.3s ease;
  }
  
  .progress-text {
    text-align: center;
    color: var(--galaxy-text-dim);
    font-size: 14px;
  }
  
  .upload-button {
    width: 100%;
    background: var(--galaxy-primary);
    color: white;
    border: none;
    padding: 16px;
    border-radius: 8px;
    font-size: 16px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.3s ease;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
  }
  
  .upload-button:hover:not(:disabled) {
    background: var(--galaxy-accent);
    transform: translateY(-2px);
  }
  
  .upload-button:disabled {
    opacity: 0.6;
    cursor: not-allowed;
    transform: none;
  }
  
  .loading-spinner {
    width: 16px;
    height: 16px;
    border: 2px solid transparent;
    border-top: 2px solid white;
    border-radius: 50%;
    animation: spin 1s linear infinite;
  }
  
  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
</style>
