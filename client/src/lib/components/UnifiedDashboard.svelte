<script>
  import { createEventDispatcher } from 'svelte';
  const dispatch = createEventDispatcher();

  export let user = null;
  export let dashboardStats = {};
  export let projects = [];
  export let uploads = [];
  export let messages = [];
  export let invoices = [];

  let activeTab = 'overview';

  const clientTabs = [
    { id: 'overview', name: 'Overview', icon: '📊' },
    { id: 'uploads', name: 'My Uploads', icon: '📸' },
    { id: 'projects', name: 'My Projects', icon: '📁' },
    { id: 'messages', name: 'Messages', icon: '💬' },
    { id: 'invoices', name: 'Invoices', icon: '💰' }
  ];

  const photographerTabs = [
    { id: 'overview', name: 'Overview', icon: '📊' },
    { id: 'projects', name: 'Active Projects', icon: '📁' },
    { id: 'clients', name: 'My Clients', icon: '👥' },
    { id: 'messages', name: 'Messages', icon: '💬' },
    { id: 'invoices', name: 'Invoices', icon: '💰' },
    { id: 'portfolio', name: 'Portfolio', icon: '🎨' }
  ];

  $: tabs = user?.role === 'photographer' ? photographerTabs : clientTabs;

  function handleTabChange(tabId) {
    activeTab = tabId;
    dispatch('tabChange', { tab: tabId });
  }

  function handleAction(action, data) {
    dispatch('action', { action, data });
  }

  function formatDate(dateString) {
    return new Date(dateString).toLocaleDateString();
  }

  function getStatusColor(status) {
    const colors = {
      'pending': 'text-yellow-400',
      'in-progress': 'text-blue-400',
      'ready-for-review': 'text-purple-400',
      'completed': 'text-green-400',
      'overdue': 'text-red-400'
    };
    return colors[status] || 'text-gray-400';
  }
</script>

<div class="min-h-screen bg-galaxy-bg">
  <!-- Header -->
  <header class="galaxy-panel p-6 mb-6">
    <div class="flex justify-between items-center">
      <div>
        <h1 class="text-2xl font-bold text-galaxy-text">
          Welcome back, {user?.name || 'User'}!
        </h1>
        <p class="text-galaxy-text-dim">
          {user?.role === 'photographer' ? 'Photographer Dashboard' : 'Client Dashboard'}
        </p>
      </div>
      <div class="flex items-center gap-4">
        <div class="text-right">
          <p class="text-galaxy-text font-medium">{user?.name}</p>
          <p class="text-galaxy-text-dim text-sm capitalize">{user?.role}</p>
        </div>
        <button 
          class="galaxy-button"
          on:click={() => handleAction('logout')}
        >
          Logout
        </button>
      </div>
    </div>
  </header>

  <!-- Navigation Tabs -->
  <nav class="galaxy-panel p-4 mb-6">
    <div class="flex flex-wrap gap-2">
      {#each tabs as tab}
        <button
          class="px-4 py-2 rounded-lg transition-all duration-200 {activeTab === tab.id ? 'bg-galaxy-primary text-white' : 'text-galaxy-text hover:bg-galaxy-dark/50'}"
          on:click={() => handleTabChange(tab.id)}
        >
          <span class="mr-2">{tab.icon}</span>
          {tab.name}
        </button>
      {/each}
    </div>
  </nav>

  <!-- Dashboard Content -->
  <div class="space-y-6">
    {#if activeTab === 'overview'}
      <!-- Overview Tab -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div class="galaxy-panel p-6">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-galaxy-text-dim text-sm">Total Projects</p>
              <p class="text-2xl font-bold text-galaxy-text">{dashboardStats.totalProjects || 0}</p>
            </div>
            <div class="text-3xl">📁</div>
          </div>
        </div>
        
        <div class="galaxy-panel p-6">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-galaxy-text-dim text-sm">Active Projects</p>
              <p class="text-2xl font-bold text-galaxy-text">{dashboardStats.activeProjects || 0}</p>
            </div>
            <div class="text-3xl">🔄</div>
          </div>
        </div>
        
        <div class="galaxy-panel p-6">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-galaxy-text-dim text-sm">Total Messages</p>
              <p class="text-2xl font-bold text-galaxy-text">{dashboardStats.totalMessages || 0}</p>
            </div>
            <div class="text-3xl">💬</div>
          </div>
        </div>
        
        <div class="galaxy-panel p-6">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-galaxy-text-dim text-sm">Pending Invoices</p>
              <p class="text-2xl font-bold text-galaxy-text">{dashboardStats.pendingInvoices || 0}</p>
            </div>
            <div class="text-3xl">💰</div>
          </div>
        </div>
      </div>

      <!-- Recent Activity -->
      <div class="galaxy-panel p-6">
        <h3 class="text-xl font-semibold text-galaxy-text mb-4">Recent Activity</h3>
        <div class="space-y-4">
          {#if projects.length > 0}
            <div class="flex items-center justify-between p-4 bg-galaxy-dark/30 rounded-lg">
              <div class="flex items-center gap-4">
                <div class="text-2xl">📁</div>
                <div>
                  <p class="text-galaxy-text font-medium">Latest Project: {projects[0].title}</p>
                  <p class="text-galaxy-text-dim text-sm">Status: {projects[0].status}</p>
                </div>
              </div>
              <button 
                class="galaxy-button"
                on:click={() => handleAction('viewProject', projects[0])}
              >
                View
              </button>
            </div>
          {/if}
          
          {#if messages.length > 0}
            <div class="flex items-center justify-between p-4 bg-galaxy-dark/30 rounded-lg">
              <div class="flex items-center gap-4">
                <div class="text-2xl">💬</div>
                <div>
                  <p class="text-galaxy-text font-medium">Latest Message</p>
                  <p class="text-galaxy-text-dim text-sm">From: {messages[0].senderName}</p>
                </div>
              </div>
              <button 
                class="galaxy-button"
                on:click={() => handleAction('viewMessage', messages[0])}
              >
                View
              </button>
            </div>
          {/if}
        </div>
      </div>
    {:else if activeTab === 'projects'}
      <!-- Projects Tab -->
      <div class="galaxy-panel p-6">
        <div class="flex justify-between items-center mb-6">
          <h3 class="text-xl font-semibold text-galaxy-text">Projects</h3>
          <button 
            class="galaxy-button"
            on:click={() => handleAction('createProject')}
          >
            New Project
          </button>
        </div>
        
        <div class="space-y-4">
          {#each projects as project}
            <div class="p-4 bg-galaxy-dark/30 rounded-lg border border-galaxy-primary/20">
              <div class="flex items-center justify-between">
                <div>
                  <h4 class="text-galaxy-text font-medium">{project.title}</h4>
                  <p class="text-galaxy-text-dim text-sm">{project.description}</p>
                  <div class="flex items-center gap-4 mt-2 text-sm">
                    <span class="text-galaxy-text-dim">Due: {formatDate(project.dueDate)}</span>
                    <span class="text-galaxy-text-dim">Budget: ${project.budget}</span>
                    <span class="{getStatusColor(project.status)}">{project.status}</span>
                  </div>
                </div>
                <div class="flex gap-2">
                  <button 
                    class="galaxy-button"
                    on:click={() => handleAction('viewProject', project)}
                  >
                    View
                  </button>
                  <button 
                    class="galaxy-button bg-gray-600 hover:bg-gray-700"
                    on:click={() => handleAction('messageProject', project)}
                  >
                    Message
                  </button>
                </div>
              </div>
            </div>
          {:else}
            <p class="text-center text-galaxy-text-dim py-8">No projects found</p>
          {/each}
        </div>
      </div>
    {:else if activeTab === 'uploads' && user?.role === 'client'}
      <!-- Uploads Tab (Client Only) -->
      <div class="galaxy-panel p-6">
        <div class="flex justify-between items-center mb-6">
          <h3 class="text-xl font-semibold text-galaxy-text">My Uploads</h3>
          <button 
            class="galaxy-button"
            on:click={() => handleAction('uploadFiles')}
          >
            Upload Files
          </button>
        </div>
        
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {#each uploads as upload}
            <div class="p-4 bg-galaxy-dark/30 rounded-lg border border-galaxy-primary/20">
              <div class="text-center">
                <div class="text-3xl mb-2">📸</div>
                <h4 class="text-galaxy-text font-medium">{upload.originalName}</h4>
                <p class="text-galaxy-text-dim text-sm">{formatDate(upload.uploadDate)}</p>
                <button 
                  class="galaxy-button mt-2"
                  on:click={() => handleAction('viewUpload', upload)}
                >
                  View
                </button>
              </div>
            </div>
          {:else}
            <p class="text-center text-galaxy-text-dim py-8 col-span-full">No uploads found</p>
          {/each}
        </div>
      </div>
    {:else if activeTab === 'clients' && user?.role === 'photographer'}
      <!-- Clients Tab (Photographer Only) -->
      <div class="galaxy-panel p-6">
        <h3 class="text-xl font-semibold text-galaxy-text mb-6">My Clients</h3>
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {#each projects as project}
            <div class="p-4 bg-galaxy-dark/30 rounded-lg border border-galaxy-primary/20">
              <div class="text-center">
                <div class="text-3xl mb-2">👤</div>
                <h4 class="text-galaxy-text font-medium">{project.clientName || 'Client'}</h4>
                <p class="text-galaxy-text-dim text-sm">Project: {project.title}</p>
                <button 
                  class="galaxy-button mt-2"
                  on:click={() => handleAction('messageClient', project)}
                >
                  Message
                </button>
              </div>
            </div>
          {:else}
            <p class="text-center text-galaxy-text-dim py-8 col-span-full">No clients found</p>
          {/each}
        </div>
      </div>
    {:else if activeTab === 'messages'}
      <!-- Messages Tab -->
      <div class="galaxy-panel p-6">
        <h3 class="text-xl font-semibold text-galaxy-text mb-6">Messages</h3>
        <div class="space-y-4">
          {#each messages as message}
            <div class="p-4 bg-galaxy-dark/30 rounded-lg border border-galaxy-primary/20">
              <div class="flex items-center justify-between">
                <div>
                  <h4 class="text-galaxy-text font-medium">{message.senderName}</h4>
                  <p class="text-galaxy-text-dim text-sm">{message.message}</p>
                  <p class="text-galaxy-text-dim text-xs mt-1">{formatDate(message.timestamp)}</p>
                </div>
                <button 
                  class="galaxy-button"
                  on:click={() => handleAction('viewMessage', message)}
                >
                  Reply
                </button>
              </div>
            </div>
          {:else}
            <p class="text-center text-galaxy-text-dim py-8">No messages found</p>
          {/each}
        </div>
      </div>
    {:else if activeTab === 'invoices'}
      <!-- Invoices Tab -->
      <div class="galaxy-panel p-6">
        <div class="flex justify-between items-center mb-6">
          <h3 class="text-xl font-semibold text-galaxy-text">Invoices</h3>
          {#if user?.role === 'photographer'}
            <button 
              class="galaxy-button"
              on:click={() => handleAction('createInvoice')}
            >
              Create Invoice
            </button>
          {/if}
        </div>
        
        <div class="space-y-4">
          {#each invoices as invoice}
            <div class="p-4 bg-galaxy-dark/30 rounded-lg border border-galaxy-primary/20">
              <div class="flex items-center justify-between">
                <div>
                  <h4 class="text-galaxy-text font-medium">{invoice.description}</h4>
                  <p class="text-galaxy-text-dim text-sm">Amount: ${invoice.amount}</p>
                  <p class="text-galaxy-text-dim text-sm">Due: {formatDate(invoice.dueDate)}</p>
                  <span class="{getStatusColor(invoice.status)} text-sm">{invoice.status}</span>
                </div>
                <div class="flex gap-2">
                  <button 
                    class="galaxy-button"
                    on:click={() => handleAction('viewInvoice', invoice)}
                  >
                    View
                  </button>
                  {#if invoice.status === 'pending' && user?.role === 'client'}
                    <button 
                      class="galaxy-button bg-green-600 hover:bg-green-700"
                      on:click={() => handleAction('payInvoice', invoice)}
                    >
                      Pay
                    </button>
                  {/if}
                </div>
              </div>
            </div>
          {:else}
            <p class="text-center text-galaxy-text-dim py-8">No invoices found</p>
          {/each}
        </div>
      </div>
    {:else if activeTab === 'portfolio' && user?.role === 'photographer'}
      <!-- Portfolio Tab (Photographer Only) -->
      <div class="galaxy-panel p-6">
        <div class="flex justify-between items-center mb-6">
          <h3 class="text-xl font-semibold text-galaxy-text">My Portfolio</h3>
          <button 
            class="galaxy-button"
            on:click={() => handleAction('addToPortfolio')}
          >
            Add Work
          </button>
        </div>
        
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {#each uploads as upload}
            <div class="p-4 bg-galaxy-dark/30 rounded-lg border border-galaxy-primary/20">
              <div class="text-center">
                <div class="text-3xl mb-2">🎨</div>
                <h4 class="text-galaxy-text font-medium">{upload.originalName}</h4>
                <p class="text-galaxy-text-dim text-sm">{formatDate(upload.uploadDate)}</p>
                <button 
                  class="galaxy-button mt-2"
                  on:click={() => handleAction('viewPortfolioItem', upload)}
                >
                  View
                </button>
              </div>
            </div>
          {:else}
            <p class="text-center text-galaxy-text-dim py-8 col-span-full">No portfolio items found</p>
          {/each}
        </div>
      </div>
    {/if}
  </div>
</div>

<style>
  .galaxy-button {
    background-color: #4a90e2;
    color: white;
    font-weight: 500;
    padding: 0.5rem 1rem;
    border-radius: 0.5rem;
    transition: all 0.2s;
  }

  .galaxy-button:hover {
    background-color: #3a7bd5;
  }
</style>
