<script>
  import { createEventDispatcher } from 'svelte';
  
  const dispatch = createEventDispatcher();
  
  export let isOpen = false;
  export let imageUrl = '';
  export let imageName = '';
  export let metadata = {};
  
  let zoomLevel = 1;
  let isDragging = false;
  let dragStart = { x: 0, y: 0 };
  let imagePosition = { x: 0, y: 0 };
  
  // Rotation functionality
  let rotation = 0;
  let isRotating = false;
  
  // Cropping functionality
  let isCropMode = false;
  let cropStart = { x: 0, y: 0 };
  let cropEnd = { x: 0, y: 0 };
  let isCropping = false;
  let cropSelection = null;
  let isCroppedImage = false; // Track if image has been cropped
  let originalImageUrl = ''; // Store original image URL
  let showSaveModal = false; // Show save options modal
  let isSaving = false; // Track save operation
  
  // Image element reference
  let imageElement;
  let containerElement;
  
  function handleClose() {
    dispatch('close');
  }
  
  // Store original image URL when component mounts
  $: if (imageUrl && !originalImageUrl && !imageUrl.startsWith('data:image')) {
    originalImageUrl = imageUrl;
  }
  
  function handleZoomIn() {
    // Disable zoom for placeholder images (but allow for cropped images)
    if (imageUrl.startsWith('data:image') && !isCroppedImage) {
      return;
    }
    zoomLevel = Math.min(zoomLevel * 1.5, 5);
  }
  
  function handleZoomOut() {
    // Disable zoom for placeholder images (but allow for cropped images)
    if (imageUrl.startsWith('data:image') && !isCroppedImage) {
      return;
    }
    zoomLevel = Math.max(zoomLevel / 1.5, 0.1);
  }
  
  function handleResetZoom() {
    // Disable zoom for placeholder images (but allow for cropped images)
    if (imageUrl.startsWith('data:image') && !isCroppedImage) {
      return;
    }
    zoomLevel = 1;
    imagePosition = { x: 0, y: 0 };
  }
  
  // Rotation functions
  function handleRotateLeft() {
    if (imageUrl.startsWith('data:image') && !isCroppedImage) return;
    rotation = (rotation - 90) % 360;
  }
  
  function handleRotateRight() {
    if (imageUrl.startsWith('data:image') && !isCroppedImage) return;
    rotation = (rotation + 90) % 360;
  }
  
  function handleResetRotation() {
    if (imageUrl.startsWith('data:image') && !isCroppedImage) return;
    rotation = 0;
  }
  
  function handleResetImage() {
    if (originalImageUrl) {
      imageUrl = originalImageUrl;
      isCroppedImage = false;
      rotation = 0;
      zoomLevel = 1;
      imagePosition = { x: 0, y: 0 };
    }
  }
  
  // Cropping functions
  function toggleCropMode() {
    if (imageUrl.startsWith('data:image') && !isCroppedImage) return;
    isCropMode = !isCropMode;
    if (!isCropMode) {
      cropSelection = null;
    }
  }
  
  function handleCropMouseDown(event) {
    if (!isCropMode || (imageUrl.startsWith('data:image') && !isCroppedImage)) return;
    
    const rect = containerElement.getBoundingClientRect();
    cropStart = {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top
    };
    isCropping = true;
  }
  
  function handleCropMouseMove(event) {
    if (!isCropping || !isCropMode || (imageUrl.startsWith('data:image') && !isCroppedImage)) return;
    
    const rect = containerElement.getBoundingClientRect();
    cropEnd = {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top
    };
    
    // Update crop selection
    cropSelection = {
      x: Math.min(cropStart.x, cropEnd.x),
      y: Math.min(cropStart.y, cropEnd.y),
      width: Math.abs(cropEnd.x - cropStart.x),
      height: Math.abs(cropEnd.y - cropStart.y)
    };
  }
  
  function handleCropMouseUp() {
    isCropping = false;
  }
  
  function applyCrop() {
    if (!cropSelection || (imageUrl.startsWith('data:image') && !isCroppedImage)) return;
    
    // Create a canvas to crop the image
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    
    img.onload = () => {
      // Calculate crop dimensions considering zoom and rotation
      const scale = zoomLevel;
      const cropX = (cropSelection.x - imagePosition.x) / scale;
      const cropY = (cropSelection.y - imagePosition.y) / scale;
      const cropWidth = cropSelection.width / scale;
      const cropHeight = cropSelection.height / scale;
      
      // Set canvas size to crop dimensions
      canvas.width = cropWidth;
      canvas.height = cropHeight;
      
      // Draw the cropped portion
      ctx.drawImage(
        img,
        cropX, cropY, cropWidth, cropHeight,
        0, 0, cropWidth, cropHeight
      );
      
      // Convert to data URL and update image
      const croppedDataUrl = canvas.toDataURL('image/jpeg', 0.9);
      imageUrl = croppedDataUrl;
      isCroppedImage = true; // Mark as cropped
      
      // Reset crop mode and selection
      isCropMode = false;
      cropSelection = null;
      zoomLevel = 1;
      imagePosition = { x: 0, y: 0 };
      rotation = 0;
    };
    
    img.src = imageUrl;
  }
  
  function cancelCrop() {
    isCropMode = false;
    cropSelection = null;
    isCropping = false;
  }
  
  function handleMouseDown(event) {
    // Disable drag for placeholder images or when in crop mode
    if ((imageUrl.startsWith('data:image') && !isCroppedImage) || isCropMode) {
      return;
    }
    
    if (zoomLevel > 1) {
      isDragging = true;
      dragStart = { x: event.clientX, y: event.clientY };
    }
  }
  
  function handleMouseMove(event) {
    if (isDragging) {
      const deltaX = event.clientX - dragStart.x;
      const deltaY = event.clientY - dragStart.y;
      
      imagePosition.x += deltaX;
      imagePosition.y += deltaY;
      
      dragStart = { x: event.clientX, y: event.clientY };
    }
  }
  
  function handleMouseUp() {
    isDragging = false;
  }
  
  function handleKeydown(event) {
    switch (event.key) {
      case 'Escape':
        if (isCropMode) {
          cancelCrop();
        } else {
          handleClose();
        }
        break;
      case '+':
      case '=':
        handleZoomIn();
        break;
      case '-':
        handleZoomOut();
        break;
      case '0':
        handleResetZoom();
        break;
      case 'r':
        handleRotateRight();
        break;
      case 'l':
        handleRotateLeft();
        break;
      case 'c':
        toggleCropMode();
        break;
      case 'Enter':
        if (isCropMode && cropSelection) {
          applyCrop();
        }
        break;
      case 'Backspace':
        if (isCroppedImage) {
          handleResetImage();
        }
        break;
    }
  }
  
  function handleDownload() {
    // Allow download for both regular images and cropped images
    if (!imageUrl.startsWith('data:image') || isCroppedImage) {
      const link = document.createElement('a');
      link.href = imageUrl;
      link.download = imageName;
      link.click();
    }
  }
  
  function handleSave() {
    showSaveModal = true;
  }
  
  function closeSaveModal() {
    showSaveModal = false;
  }
  
  async function saveImage(destination) {
    if (!imageUrl.startsWith('data:image') || !isCroppedImage) return;
    
    isSaving = true;
    try {
      // Convert data URL to blob
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      
      // Create FormData
      const formData = new FormData();
      formData.append('image', blob, imageName);
      formData.append('destination', destination);
      formData.append('originalUrl', originalImageUrl);
      
      // Get server port from the current URL
      const serverPort = window.location.port || '3000';
      
      let endpoint;
      switch (destination) {
        case 'shared-gallery':
          endpoint = `http://localhost:${serverPort}/api/shared-gallery`;
          break;
        case 'portfolio':
          endpoint = `http://localhost:${serverPort}/api/portfolio`;
          break;
        case 'uploads':
          endpoint = `http://localhost:${serverPort}/api/uploads`;
          break;
        default:
          throw new Error('Invalid destination');
      }
      
      const saveResponse = await fetch(endpoint, {
        method: 'POST',
        body: formData,
        headers: {
          'Authorization': 'Bearer mock-jwt-token-client'
        }
      });
      
      if (!saveResponse.ok) {
        throw new Error(`Failed to save image: ${saveResponse.statusText}`);
      }
      
      const result = await saveResponse.json();
      console.log('Image saved successfully:', result);
      
      // Close save modal and show success message
      showSaveModal = false;
      alert(`Image saved successfully to ${destination}!`);
      
      // Dispatch event to notify parent component
      dispatch('imageSaved', { destination, result });
      
    } catch (error) {
      console.error('Error saving image:', error);
      alert(`Error saving image: ${error.message}`);
    } finally {
      isSaving = false;
    }
  }
  
  // Keyboard event listener
  import { onMount, onDestroy } from 'svelte';
  
  onMount(() => {
    document.addEventListener('keydown', handleKeydown);
  });
  
  onDestroy(() => {
    document.removeEventListener('keydown', handleKeydown);
  });
</script>

{#if isOpen}
  <div class="modal-overlay" on:click={handleClose}>
    <div class="modal-content" on:click|stopPropagation>
      <!-- Header -->
      <div class="modal-header">
        <div class="image-info">
          <h3>{imageName}</h3>
          {#if metadata.dimensions}
            <span class="dimensions">
              {metadata.dimensions.width} × {metadata.dimensions.height}
            </span>
          {/if}
        </div>
        
        <div class="header-actions">
          <!-- Zoom Controls -->
          <button class="action-btn" on:click={handleZoomOut} title="Zoom Out (-)">
            🔍-
          </button>
          <button class="action-btn" on:click={handleResetZoom} title="Reset Zoom (0)">
            🔍
          </button>
          <button class="action-btn" on:click={handleZoomIn} title="Zoom In (+)">
            🔍+
          </button>
          
          <!-- Rotation Controls -->
          <button class="action-btn" on:click={handleRotateLeft} title="Rotate Left (L)">
            ↶
          </button>
          <button class="action-btn" on:click={handleRotateRight} title="Rotate Right (R)">
            ↷
          </button>
          <button class="action-btn" on:click={handleResetRotation} title="Reset Rotation">
            ⟲
          </button>
          {#if isCroppedImage}
            <button class="action-btn reset" on:click={handleResetImage} title="Reset to Original">
              🔄
            </button>
          {/if}
          
          <!-- Crop Controls -->
          <button 
            class="action-btn {isCropMode ? 'active' : ''}" 
            on:click={toggleCropMode} 
            title="Toggle Crop Mode (C)"
          >
            ✂️
          </button>
          
          {#if isCropMode && cropSelection}
            <button class="action-btn apply" on:click={applyCrop} title="Apply Crop (Enter)">
              ✓
            </button>
            <button class="action-btn cancel" on:click={cancelCrop} title="Cancel Crop (Esc)">
              ✕
            </button>
          {/if}
          
          {#if isCroppedImage}
            <button class="action-btn save" on:click={handleSave} title="Save Modified Image">
              💾
            </button>
          {/if}
          <button class="action-btn" on:click={handleDownload} title="Download">
            📥
          </button>
          <button class="action-btn close" on:click={handleClose} title="Close (Esc)">
            ✕
          </button>
        </div>
      </div>
      
      <!-- Image Container -->
      <div 
        bind:this={containerElement}
        class="image-container {isCropMode ? 'crop-mode' : ''}"
        on:mousedown={isCropMode ? handleCropMouseDown : handleMouseDown}
        on:mousemove={isCropMode ? handleCropMouseMove : handleMouseMove}
        on:mouseup={isCropMode ? handleCropMouseUp : handleMouseUp}
        on:mouseleave={isCropMode ? handleCropMouseUp : handleMouseUp}
      >
        {#if imageUrl.startsWith('data:image') && !isCroppedImage}
          <!-- Placeholder image - disable all interactions -->
          <img 
            src={imageUrl} 
            alt={imageName}
            class="modal-image placeholder"
          />
          <div class="placeholder-overlay">
            <div class="placeholder-message">
              <div class="placeholder-icon">⚠️</div>
              <p>Image not available</p>
              <small>This image may have been deleted or is temporarily unavailable</small>
            </div>
          </div>
        {:else}
          <!-- Real image or cropped image - enable all interactions -->
          <img 
            bind:this={imageElement}
            src={imageUrl} 
            alt={imageName}
            style="transform: scale({zoomLevel}) translate({imagePosition.x}px, {imagePosition.y}px) rotate({rotation}deg);"
            class="modal-image"
          />
          
          <!-- Crop Selection Overlay -->
          {#if isCropMode && cropSelection}
            <div 
              class="crop-selection"
              style="
                left: {cropSelection.x}px;
                top: {cropSelection.y}px;
                width: {cropSelection.width}px;
                height: {cropSelection.height}px;
              "
            >
              <div class="crop-handle crop-handle-nw"></div>
              <div class="crop-handle crop-handle-ne"></div>
              <div class="crop-handle crop-handle-sw"></div>
              <div class="crop-handle crop-handle-se"></div>
            </div>
          {/if}
        {/if}
      </div>
      
      <!-- Footer -->
      <div class="modal-footer">
        <div class="image-info">
          <span class="zoom-info">Zoom: {Math.round(zoomLevel * 100)}%</span>
          {#if rotation !== 0}
            <span class="rotation-info">Rotation: {rotation}°</span>
          {/if}
          {#if isCropMode}
            <span class="crop-info">Crop Mode Active</span>
          {/if}
          {#if isCroppedImage}
            <span class="cropped-info">✂️ Cropped</span>
          {/if}
        </div>
        <div class="shortcuts">
          <span>
            {#if isCropMode}
              Click and drag to select crop area • Enter to apply • Esc to cancel
            {:else}
              +/- to zoom • R/L to rotate • C for crop • {isCroppedImage ? 'Backspace to reset • ' : ''}Esc to close
            {/if}
          </span>
        </div>
             </div>
     </div>
   </div>
   
   <!-- Save Modal -->
   {#if showSaveModal}
     <div class="save-modal-overlay" on:click={closeSaveModal}>
       <div class="save-modal-content" on:click|stopPropagation>
         <div class="save-modal-header">
           <h3>Save Modified Image</h3>
           <button class="close-btn" on:click={closeSaveModal}>✕</button>
         </div>
         
         <div class="save-modal-body">
           <p>Choose where to save your modified image:</p>
           
           <div class="save-options">
             <button 
               class="save-option" 
               on:click={() => saveImage('shared-gallery')}
               disabled={isSaving}
             >
               <div class="save-option-icon">🖼️</div>
               <div class="save-option-text">
                 <h4>Shared Gallery</h4>
                 <p>Save to shared gallery for collaboration</p>
               </div>
             </button>
             
             <button 
               class="save-option" 
               on:click={() => saveImage('portfolio')}
               disabled={isSaving}
             >
               <div class="save-option-icon">📁</div>
               <div class="save-option-text">
                 <h4>Portfolio</h4>
                 <p>Add to your professional portfolio</p>
               </div>
             </button>
             
             <button 
               class="save-option" 
               on:click={() => saveImage('uploads')}
               disabled={isSaving}
             >
               <div class="save-option-icon">📤</div>
               <div class="save-option-text">
                 <h4>Uploads</h4>
                 <p>Save to your uploads folder</p>
               </div>
             </button>
           </div>
           
           {#if isSaving}
             <div class="saving-indicator">
               <div class="spinner"></div>
               <p>Saving image...</p>
             </div>
           {/if}
         </div>
       </div>
     </div>
   {/if}
 {/if}

<style>
  .modal-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.9);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
    backdrop-filter: blur(4px);
  }
  
  .modal-content {
    background: var(--galaxy-dark);
    border-radius: 12px;
    max-width: 95vw;
    max-height: 95vh;
    display: flex;
    flex-direction: column;
    border: 1px solid var(--galaxy-primary);
  }
  
  .modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 16px 24px;
    border-bottom: 1px solid var(--galaxy-light);
  }
  
  .image-info h3 {
    color: var(--galaxy-text);
    margin: 0 0 4px 0;
    font-size: 18px;
  }
  
  .dimensions {
    color: var(--galaxy-text-dim);
    font-size: 14px;
  }
  
  .header-actions {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
  }
  
  .action-btn {
    background: var(--galaxy-light);
    border: none;
    border-radius: 6px;
    padding: 8px 12px;
    color: var(--galaxy-text);
    cursor: pointer;
    transition: all 0.3s ease;
    font-size: 14px;
  }
  
  .action-btn:hover {
    background: var(--galaxy-primary);
    color: white;
  }
  
  .action-btn.active {
    background: var(--galaxy-primary);
    color: white;
  }
  
  .action-btn.apply {
    background: rgba(34, 197, 94, 0.1);
    color: #22c55e;
  }
  
  .action-btn.apply:hover {
    background: rgba(34, 197, 94, 0.2);
  }
  
  .action-btn.cancel {
    background: rgba(239, 68, 68, 0.1);
    color: #ef4444;
  }
  
  .action-btn.cancel:hover {
    background: rgba(239, 68, 68, 0.2);
  }
  
  .action-btn.reset {
    background: rgba(245, 158, 11, 0.1);
    color: #f59e0b;
  }
  
  .action-btn.reset:hover {
    background: rgba(245, 158, 11, 0.2);
  }
  
  .action-btn.save {
    background: rgba(34, 197, 94, 0.1);
    color: #22c55e;
  }
  
  .action-btn.save:hover {
    background: rgba(34, 197, 94, 0.2);
  }
  
  .action-btn.close {
    background: rgba(239, 68, 68, 0.1);
    color: #ef4444;
  }
  
  .action-btn.close:hover {
    background: rgba(239, 68, 68, 0.2);
  }
  
  .image-container {
    flex: 1;
    overflow: hidden;
    position: relative;
    cursor: grab;
    min-height: 400px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  
  .image-container.crop-mode {
    cursor: crosshair;
  }
  
  .image-container:active {
    cursor: grabbing;
  }
  
  .image-container.crop-mode:active {
    cursor: crosshair;
  }
  
  .modal-image {
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
    transition: transform 0.1s ease;
    user-select: none;
  }
  
  .modal-image.placeholder {
    transform: none !important;
    cursor: default;
  }
  
  .placeholder-overlay {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.7);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 10;
  }
  
  .placeholder-message {
    text-align: center;
    color: white;
    padding: 20px;
  }
  
  .placeholder-icon {
    font-size: 48px;
    margin-bottom: 16px;
  }
  
  .placeholder-message p {
    font-size: 18px;
    font-weight: 500;
    margin: 0 0 8px 0;
  }
  
  .placeholder-message small {
    font-size: 14px;
    opacity: 0.8;
  }
  
  /* Crop Selection Styles */
  .crop-selection {
    position: absolute;
    border: 2px solid #4a90e2;
    background: rgba(74, 144, 226, 0.1);
    pointer-events: none;
    z-index: 5;
  }
  
  .crop-handle {
    position: absolute;
    width: 8px;
    height: 8px;
    background: #4a90e2;
    border: 1px solid white;
    border-radius: 50%;
  }
  
  .crop-handle-nw {
    top: -4px;
    left: -4px;
    cursor: nw-resize;
  }
  
  .crop-handle-ne {
    top: -4px;
    right: -4px;
    cursor: ne-resize;
  }
  
  .crop-handle-sw {
    bottom: -4px;
    left: -4px;
    cursor: sw-resize;
  }
  
  .crop-handle-se {
    bottom: -4px;
    right: -4px;
    cursor: se-resize;
  }
  
  .modal-footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 12px 24px;
    border-top: 1px solid var(--galaxy-light);
    background: var(--galaxy-light);
  }
  
  .image-info {
    display: flex;
    gap: 16px;
    align-items: center;
  }
  
  .zoom-info,
  .rotation-info,
  .crop-info,
  .cropped-info {
    color: var(--galaxy-text);
    font-weight: 500;
    font-size: 14px;
  }
  
  .crop-info {
    color: #4a90e2;
  }
  
  .cropped-info {
    color: #22c55e;
  }
  
  .shortcuts {
    color: var(--galaxy-text-dim);
    font-size: 12px;
  }
  
  @media (max-width: 768px) {
    .modal-content {
      max-width: 100vw;
      max-height: 100vh;
      border-radius: 0;
    }
    
    .modal-header {
      padding: 12px 16px;
    }
    
    .header-actions {
      gap: 4px;
    }
    
    .action-btn {
      padding: 6px 8px;
      font-size: 12px;
    }
    
    .modal-footer {
      padding: 8px 16px;
      flex-direction: column;
      gap: 8px;
      text-align: center;
    }
    
    .image-info {
      flex-direction: column;
      gap: 4px;
         }
   }
   
   /* Save Modal Styles */
   .save-modal-overlay {
     position: fixed;
     top: 0;
     left: 0;
     right: 0;
     bottom: 0;
     background: rgba(0, 0, 0, 0.8);
     display: flex;
     align-items: center;
     justify-content: center;
     z-index: 2000;
     backdrop-filter: blur(4px);
   }
   
   .save-modal-content {
     background: var(--galaxy-dark);
     border-radius: 12px;
     max-width: 500px;
     width: 90vw;
     border: 1px solid var(--galaxy-primary);
   }
   
   .save-modal-header {
     display: flex;
     justify-content: space-between;
     align-items: center;
     padding: 20px 24px;
     border-bottom: 1px solid var(--galaxy-light);
   }
   
   .save-modal-header h3 {
     color: var(--galaxy-text);
     margin: 0;
     font-size: 18px;
   }
   
   .close-btn {
     background: none;
     border: none;
     color: var(--galaxy-text-dim);
     font-size: 20px;
     cursor: pointer;
     padding: 4px;
     border-radius: 4px;
     transition: all 0.3s ease;
   }
   
   .close-btn:hover {
     background: var(--galaxy-light);
     color: var(--galaxy-text);
   }
   
   .save-modal-body {
     padding: 24px;
   }
   
   .save-modal-body p {
     color: var(--galaxy-text);
     margin: 0 0 20px 0;
     font-size: 14px;
   }
   
   .save-options {
     display: flex;
     flex-direction: column;
     gap: 12px;
   }
   
   .save-option {
     display: flex;
     align-items: center;
     gap: 16px;
     padding: 16px;
     background: var(--galaxy-light);
     border: 1px solid transparent;
     border-radius: 8px;
     cursor: pointer;
     transition: all 0.3s ease;
     text-align: left;
   }
   
   .save-option:hover:not(:disabled) {
     border-color: var(--galaxy-primary);
     background: rgba(74, 144, 226, 0.1);
   }
   
   .save-option:disabled {
     opacity: 0.5;
     cursor: not-allowed;
   }
   
   .save-option-icon {
     font-size: 24px;
     width: 40px;
     text-align: center;
   }
   
   .save-option-text h4 {
     color: var(--galaxy-text);
     margin: 0 0 4px 0;
     font-size: 16px;
   }
   
   .save-option-text p {
     color: var(--galaxy-text-dim);
     margin: 0;
     font-size: 12px;
   }
   
   .saving-indicator {
     display: flex;
     align-items: center;
     justify-content: center;
     gap: 12px;
     margin-top: 20px;
     padding: 16px;
     background: var(--galaxy-light);
     border-radius: 8px;
   }
   
   .spinner {
     width: 20px;
     height: 20px;
     border: 2px solid var(--galaxy-light);
     border-top: 2px solid var(--galaxy-primary);
     border-radius: 50%;
     animation: spin 1s linear infinite;
   }
   
   @keyframes spin {
     0% { transform: rotate(0deg); }
     100% { transform: rotate(360deg); }
   }
   
   .saving-indicator p {
     color: var(--galaxy-text);
     margin: 0;
     font-size: 14px;
   }
 </style>
