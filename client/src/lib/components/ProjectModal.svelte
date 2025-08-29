<script>
  import { createEventDispatcher } from 'svelte';
  const dispatch = createEventDispatcher();
  
  export let isOpen = false;
  export let project = null;
  export let isEditing = false;
  
  let formData = {
    title: '',
    description: '',
    budget: '',
    startDate: '',
    dueDate: '',
    priority: 'medium',
    tags: '',
    status: 'pending'
  };
  
  let isLoading = false;
  let errorMessage = '';
  
  // Reset form when modal opens/closes
  $: if (isOpen) {
    if (isEditing && project) {
      formData = {
        title: project.title || '',
        description: project.description || '',
        budget: project.budget?.toString() || '',
        startDate: project.startDate ? new Date(project.startDate).toISOString().split('T')[0] : '',
        dueDate: project.dueDate ? new Date(project.dueDate).toISOString().split('T')[0] : '',
        priority: project.priority || 'medium',
        tags: project.tags ? project.tags.join(', ') : '',
        status: project.status || 'pending'
      };
    } else {
      formData = {
        title: '',
        description: '',
        budget: '',
        startDate: '',
        dueDate: '',
        priority: 'medium',
        tags: '',
        status: 'pending'
      };
    }
    errorMessage = '';
  }
  
  function handleClose() {
    dispatch('close');
  }
  
  async function handleSubmit() {
    if (!formData.title.trim() || !formData.description.trim()) {
      errorMessage = 'Title and description are required';
      return;
    }
    
    if (!formData.budget || isNaN(Number(formData.budget))) {
      errorMessage = 'Please enter a valid budget amount';
      return;
    }
    
    if (!formData.startDate || !formData.dueDate) {
      errorMessage = 'Start date and due date are required';
      return;
    }
    
    if (new Date(formData.startDate) >= new Date(formData.dueDate)) {
      errorMessage = 'Due date must be after start date';
      return;
    }
    
    isLoading = true;
    errorMessage = '';
    
    try {
      const projectData = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        budget: Number(formData.budget),
        startDate: new Date(formData.startDate).toISOString(),
        dueDate: new Date(formData.dueDate).toISOString(),
        priority: formData.priority,
        tags: formData.tags ? formData.tags.split(',').map(tag => tag.trim()).filter(tag => tag) : [],
        status: formData.status
      };
      
      if (isEditing && project) {
        projectData.id = project.id;
      }
      
      dispatch('submit', { project: projectData, isEditing });
      
    } catch (error) {
      errorMessage = 'Failed to save project: ' + error.message;
    } finally {
      isLoading = false;
    }
  }
  
  function handleKeydown(event) {
    if (event.key === 'Escape') {
      handleClose();
    }
  }
</script>

<svelte:window on:keydown={handleKeydown} />

{#if isOpen}
  <div class="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50" on:click={handleClose}>
    <div class="galaxy-panel p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto" on:click|stopPropagation>
      <div class="flex justify-between items-center mb-6">
        <h3 class="text-xl font-semibold text-galaxy-text">
          {isEditing ? 'Edit Project' : 'Create New Project'}
        </h3>
        <button 
          class="text-galaxy-text-dim hover:text-galaxy-text text-2xl"
          on:click={handleClose}
        >
          ×
        </button>
      </div>
      
      <form on:submit|preventDefault={handleSubmit} class="space-y-6">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label for="title" class="block text-sm font-medium text-galaxy-text mb-2">
              Project Title *
            </label>
            <input 
              type="text" 
              id="title" 
              bind:value={formData.title}
              class="galaxy-input w-full" 
              placeholder="Enter project title"
              required
            />
          </div>
          
          <div>
            <label for="budget" class="block text-sm font-medium text-galaxy-text mb-2">
              Budget ($) *
            </label>
            <input 
              type="number" 
              id="budget" 
              bind:value={formData.budget}
              class="galaxy-input w-full" 
              placeholder="0.00"
              min="0"
              step="0.01"
              required
            />
          </div>
        </div>
        
        <div>
          <label for="description" class="block text-sm font-medium text-galaxy-text mb-2">
            Description *
          </label>
          <textarea 
            id="description" 
            bind:value={formData.description}
            class="galaxy-input w-full h-24 resize-none"
            placeholder="Describe the project requirements..."
            required
          ></textarea>
        </div>
        
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label for="startDate" class="block text-sm font-medium text-galaxy-text mb-2">
              Start Date *
            </label>
            <input 
              type="date" 
              id="startDate" 
              bind:value={formData.startDate}
              class="galaxy-input w-full"
              required
            />
          </div>
          
          <div>
            <label for="dueDate" class="block text-sm font-medium text-galaxy-text mb-2">
              Due Date *
            </label>
            <input 
              type="date" 
              id="dueDate" 
              bind:value={formData.dueDate}
              class="galaxy-input w-full"
              required
            />
          </div>
        </div>
        
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <label for="priority" class="block text-sm font-medium text-galaxy-text mb-2">
              Priority
            </label>
            <select id="priority" bind:value={formData.priority} class="galaxy-input w-full">
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
          
          <div>
            <label for="status" class="block text-sm font-medium text-galaxy-text mb-2">
              Status
            </label>
            <select id="status" bind:value={formData.status} class="galaxy-input w-full">
              <option value="pending">Pending</option>
              <option value="in-progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          
          <div>
            <label for="tags" class="block text-sm font-medium text-galaxy-text mb-2">
              Tags
            </label>
            <input 
              type="text" 
              id="tags" 
              bind:value={formData.tags}
              class="galaxy-input w-full" 
              placeholder="wedding, portrait, event"
            />
            <p class="text-xs text-galaxy-text-dim mt-1">Separate tags with commas</p>
          </div>
        </div>
        
        {#if errorMessage}
          <div class="bg-red-900/20 border border-red-500/30 text-red-400 p-3 rounded">
            {errorMessage}
          </div>
        {/if}
        
        <div class="flex gap-3 pt-4">
          <button 
            type="submit" 
            class="galaxy-button flex-1"
            disabled={isLoading}
          >
            {#if isLoading}
              <span class="inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2"></span>
              Saving...
            {:else}
              {isEditing ? 'Update Project' : 'Create Project'}
            {/if}
          </button>
          <button 
            type="button" 
            class="galaxy-button flex-1 bg-gray-600"
            on:click={handleClose}
            disabled={isLoading}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  </div>
{/if}

<style>
  .galaxy-input {
    background-color: rgba(26, 26, 46, 0.5);
    border: 1px solid rgba(74, 144, 226, 0.3);
    color: #e2e8f0;
    border-radius: 0.5rem;
    padding: 0.5rem 0.75rem;
    transition: all 0.2s;
  }
  
  .galaxy-input:focus {
    outline: none;
    border-color: #4a90e2;
    box-shadow: 0 0 0 1px rgba(74, 144, 226, 0.2);
  }
  
  .galaxy-input::placeholder {
    color: #94a3b8;
  }
  
  .galaxy-button {
    background-color: #4a90e2;
    color: white;
    font-weight: 500;
    padding: 0.5rem 1rem;
    border-radius: 0.5rem;
    transition: all 0.2s;
    border: none;
    cursor: pointer;
  }
  
  .galaxy-button:hover:not(:disabled) {
    background-color: rgba(74, 144, 226, 0.8);
  }
  
  .galaxy-button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  
  .galaxy-panel {
    background-color: rgba(26, 26, 46, 0.8);
    backdrop-filter: blur(8px);
    border: 1px solid rgba(74, 144, 226, 0.2);
    border-radius: 0.75rem;
    box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
  }
</style>
