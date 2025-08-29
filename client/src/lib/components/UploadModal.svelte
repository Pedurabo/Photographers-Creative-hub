<script>
  import { createEventDispatcher } from 'svelte';
  import UploadTemplate from './UploadTemplate.svelte';
  
  const dispatch = createEventDispatcher();
  
  export let isOpen = false;
  export let serverPort = '3000';
  export let uploadType = 'uploads';
  export let projects = [];
  export let userType = 'client';
  
  function handleClose() {
    dispatch('close');
  }
  
  function handleUploadComplete(event) {
    dispatch('uploadComplete', event.detail);
  }
  
  function handleFilesSelected(event) {
    dispatch('filesSelected', event.detail);
  }
  
  function handleFilesRemoved(event) {
    dispatch('filesRemoved', event.detail);
  }
</script>

{#if isOpen}
  <div class="modal-overlay" on:click={handleClose}>
    <div class="modal-content" on:click|stopPropagation>
      <div class="modal-header">
        <h2 class="text-xl font-semibold text-galaxy-text">
          {uploadType === 'portfolio' ? 'Add to Portfolio' : 
           uploadType === 'shared-gallery' ? 'Add Photos to Shared Gallery' : 
           'Upload Files'}
        </h2>
        <button 
          class="modal-close-button"
          on:click={handleClose}
          aria-label="Close modal"
        >
          ×
        </button>
      </div>
      
      <div class="modal-body">
        <UploadTemplate 
          {serverPort}
          {uploadType}
          {projects}
          {userType}
          on:filesSelected={handleFilesSelected}
          on:filesRemoved={handleFilesRemoved}
          on:uploadComplete={handleUploadComplete}
        />
      </div>
    </div>
  </div>
{/if}

<style>
  .modal-overlay {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background-color: rgba(0, 0, 0, 0.8);
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 1000;
    backdrop-filter: blur(4px);
  }
  
  .modal-content {
    background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%);
    border: 1px solid #4a90e2;
    border-radius: 12px;
    max-width: 90vw;
    max-height: 90vh;
    width: 800px;
    overflow: hidden;
    box-shadow: 0 20px 40px rgba(0, 0, 0, 0.5);
    animation: modalSlideIn 0.3s ease-out;
  }
  
  .modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 1.5rem 2rem;
    border-bottom: 1px solid #4a90e2;
    background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
  }
  
  .modal-close-button {
    background: none;
    border: none;
    color: #4a90e2;
    font-size: 2rem;
    cursor: pointer;
    padding: 0.5rem;
    border-radius: 50%;
    width: 40px;
    height: 40px;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s ease;
  }
  
  .modal-close-button:hover {
    background-color: rgba(74, 144, 226, 0.1);
    color: #6ba3f0;
  }
  
  .modal-body {
    padding: 2rem;
    max-height: calc(90vh - 120px);
    overflow-y: auto;
  }
  
  @keyframes modalSlideIn {
    from {
      opacity: 0;
      transform: translateY(-20px) scale(0.95);
    }
    to {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
  }
  
  /* Custom scrollbar for modal body */
  .modal-body::-webkit-scrollbar {
    width: 8px;
  }
  
  .modal-body::-webkit-scrollbar-track {
    background: rgba(74, 144, 226, 0.1);
    border-radius: 4px;
  }
  
  .modal-body::-webkit-scrollbar-thumb {
    background: #4a90e2;
    border-radius: 4px;
  }
  
  .modal-body::-webkit-scrollbar-thumb:hover {
    background: #6ba3f0;
  }
</style>
