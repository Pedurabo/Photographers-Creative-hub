<script>
  import { createEventDispatcher } from 'svelte';
  const dispatch = createEventDispatcher();

  export let selectedRole = 'client';
  export let isLoading = false;

  const roles = [
    {
      id: 'client',
      name: 'Client',
      description: 'Upload photos, track projects, and communicate with photographers',
      icon: '📸',
      color: 'bg-blue-600'
    },
    {
      id: 'photographer',
      name: 'Photographer',
      description: 'Manage projects, edit photos, and collaborate with clients',
      icon: '🎨',
      color: 'bg-purple-600'
    }
  ];

  function handleRoleSelect(role) {
    selectedRole = role;
    dispatch('roleChange', { role });
  }

  function handleContinue() {
    dispatch('continue', { role: selectedRole });
  }
</script>

<div class="galaxy-panel p-8 max-w-2xl mx-auto">
  <div class="text-center mb-8">
    <h2 class="text-2xl font-bold text-galaxy-text mb-2">Welcome to Photographers Creative Hub</h2>
    <p class="text-galaxy-text-dim">Choose your role to get started</p>
  </div>

  <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
    {#each roles as role}
      <div 
        class="galaxy-card cursor-pointer transition-all duration-300 {selectedRole === role.id ? 'ring-2 ring-galaxy-primary' : 'hover:ring-1 hover:ring-galaxy-primary/50'}"
        on:click={() => handleRoleSelect(role.id)}
        on:keydown={(e) => e.key === 'Enter' && handleRoleSelect(role.id)}
        role="button"
        tabindex="0"
      >
        <div class="text-center p-6">
          <div class="text-4xl mb-4">{role.icon}</div>
          <h3 class="text-xl font-semibold text-galaxy-text mb-2">{role.name}</h3>
          <p class="text-galaxy-text-dim text-sm">{role.description}</p>
        </div>
      </div>
    {/each}
  </div>

  <div class="text-center">
    <button 
      class="galaxy-button px-8 py-3 text-lg"
      on:click={handleContinue}
      disabled={isLoading}
    >
      {#if isLoading}
        <span class="inline-block animate-spin mr-2">⏳</span>
        Loading...
      {:else}
        Continue as {selectedRole === 'client' ? 'Client' : 'Photographer'}
      {/if}
    </button>
  </div>
</div>

<style>
  .galaxy-card {
    background-color: rgba(26, 26, 46, 0.6);
    backdrop-filter: blur(8px);
    border: 1px solid rgba(74, 144, 226, 0.2);
    border-radius: 0.75rem;
    transition: all 0.3s ease;
  }

  .galaxy-card:hover {
    background-color: rgba(26, 26, 46, 0.8);
    transform: translateY(-2px);
  }

  .galaxy-button {
    background-color: #4a90e2;
    color: white;
    font-weight: 500;
    border-radius: 0.5rem;
    transition: all 0.2s;
  }

  .galaxy-button:hover {
    background-color: #3a7bd5;
  }

  .galaxy-button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
</style>
