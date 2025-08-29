<script>
  import { createEventDispatcher } from 'svelte';
  const dispatch = createEventDispatcher();
  
  export let isOpen = false;
  export let invoice = null;
  export let isEditing = false;
  
  let formData = {
    description: '',
    amount: '',
    dueDate: '',
    status: 'pending',
    projectId: '',
    items: []
  };
  
  let isLoading = false;
  let errorMessage = '';
  let newItem = { description: '', quantity: 1, unitPrice: '' };
  
  // Reset form when modal opens/closes
  $: if (isOpen) {
    if (isEditing && invoice) {
      formData = {
        description: invoice.description || '',
        amount: invoice.amount?.toString() || '',
        dueDate: invoice.dueDate ? new Date(invoice.dueDate).toISOString().split('T')[0] : '',
        status: invoice.status || 'pending',
        projectId: invoice.projectId?.toString() || '',
        items: invoice.items || []
      };
    } else {
      formData = {
        description: '',
        amount: '',
        dueDate: '',
        status: 'pending',
        projectId: '',
        items: []
      };
    }
    errorMessage = '';
  }
  
  function handleClose() {
    dispatch('close');
  }
  
  function addItem() {
    if (newItem.description && newItem.unitPrice) {
      formData.items = [...formData.items, { ...newItem }];
      newItem = { description: '', quantity: 1, unitPrice: '' };
    }
  }
  
  function removeItem(index) {
    formData.items = formData.items.filter((_, i) => i !== index);
  }
  
  function calculateTotal() {
    return formData.items.reduce((total, item) => {
      return total + (parseFloat(item.quantity) * parseFloat(item.unitPrice));
    }, 0);
  }
  
  function handleSubmit() {
    if (!formData.description || !formData.amount || !formData.dueDate) {
      errorMessage = 'Please fill in all required fields';
      return;
    }
    
    const invoiceData = {
      ...formData,
      amount: parseFloat(formData.amount),
      items: formData.items.map(item => ({
        ...item,
        quantity: parseInt(item.quantity),
        unitPrice: parseFloat(item.unitPrice)
      }))
    };
    
    if (isEditing && invoice) {
      invoiceData.id = invoice.id;
    }
    
    dispatch('submit', { invoice: invoiceData, isEditing });
  }
  
  function formatCurrency(amount) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  }
  
  function getStatusColor(status) {
    switch (status) {
      case 'paid': return 'text-green-400';
      case 'pending': return 'text-yellow-400';
      case 'overdue': return 'text-red-400';
      default: return 'text-gray-400';
    }
  }
</script>

<svelte:window on:keydown={(e) => e.key === 'Escape' && handleClose()} />

{#if isOpen}
  <div class="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50" on:click={handleClose}>
    <div class="galaxy-panel p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto" on:click|stopPropagation>
      <!-- Header -->
      <div class="flex justify-between items-center mb-6">
        <div>
          <h3 class="text-xl font-semibold text-galaxy-text">
            {isEditing ? 'Edit Invoice' : 'Create New Invoice'}
          </h3>
          <p class="text-galaxy-text-dim text-sm">
            {isEditing ? 'Update invoice details' : 'Create a new invoice for your project'}
          </p>
        </div>
        <button 
          class="text-galaxy-text-dim hover:text-galaxy-text text-2xl"
          on:click={handleClose}
        >
          ×
        </button>
      </div>
      
      <!-- Invoice Form -->
      <form on:submit|preventDefault={handleSubmit} class="space-y-6">
        <!-- Basic Information -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label for="description" class="block text-sm font-medium text-galaxy-text mb-2">
              Description *
            </label>
            <input 
              type="text" 
              id="description"
              bind:value={formData.description}
              class="galaxy-input w-full"
              placeholder="Invoice description"
              required
            />
          </div>
          
          <div>
            <label for="amount" class="block text-sm font-medium text-galaxy-text mb-2">
              Total Amount *
            </label>
            <input 
              type="number" 
              id="amount"
              bind:value={formData.amount}
              class="galaxy-input w-full"
              placeholder="0.00"
              step="0.01"
              min="0"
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
          
          <div>
            <label for="status" class="block text-sm font-medium text-galaxy-text mb-2">
              Status
            </label>
            <select 
              id="status"
              bind:value={formData.status}
              class="galaxy-input w-full"
            >
              <option value="pending">Pending</option>
              <option value="paid">Paid</option>
              <option value="overdue">Overdue</option>
            </select>
          </div>
        </div>
        
        <!-- Invoice Items -->
        <div>
          <h4 class="text-lg font-medium text-galaxy-text mb-4">Invoice Items</h4>
          
          <!-- Add New Item -->
          <div class="grid grid-cols-1 md:grid-cols-4 gap-3 mb-4 p-4 bg-galaxy-dark/30 rounded-lg">
            <input 
              type="text" 
              bind:value={newItem.description}
              class="galaxy-input"
              placeholder="Item description"
            />
            <input 
              type="number" 
              bind:value={newItem.quantity}
              class="galaxy-input"
              placeholder="Qty"
              min="1"
            />
            <input 
              type="number" 
              bind:value={newItem.unitPrice}
              class="galaxy-input"
              placeholder="Unit price"
              step="0.01"
              min="0"
            />
            <button 
              type="button"
              class="galaxy-button"
              on:click={addItem}
            >
              Add Item
            </button>
          </div>
          
          <!-- Items List -->
          {#if formData.items.length > 0}
            <div class="space-y-2">
              {#each formData.items as item, index}
                <div class="flex items-center gap-3 p-3 bg-galaxy-dark/20 rounded-lg">
                  <div class="flex-1">
                    <p class="text-galaxy-text font-medium">{item.description}</p>
                    <p class="text-galaxy-text-dim text-sm">
                      Qty: {item.quantity} × {formatCurrency(item.unitPrice)} = {formatCurrency(item.quantity * item.unitPrice)}
                    </p>
                  </div>
                  <button 
                    type="button"
                    class="text-red-400 hover:text-red-300"
                    on:click={() => removeItem(index)}
                  >
                    Remove
                  </button>
                </div>
              {/each}
              
              <div class="text-right p-3 bg-galaxy-primary/10 rounded-lg">
                <p class="text-lg font-semibold text-galaxy-text">
                  Total: {formatCurrency(calculateTotal())}
                </p>
              </div>
            </div>
          {:else}
            <div class="text-center py-8 text-galaxy-text-dim">
              <p>No items added yet. Add items to build your invoice.</p>
            </div>
          {/if}
        </div>
        
        <!-- Error Message -->
        {#if errorMessage}
          <div class="bg-red-900/20 border border-red-500/30 text-red-400 p-3 rounded">
            {errorMessage}
          </div>
        {/if}
        
        <!-- Action Buttons -->
        <div class="flex justify-end gap-3 pt-4 border-t border-galaxy-primary/20">
          <button 
            type="button"
            class="px-4 py-2 text-galaxy-text-dim hover:text-galaxy-text"
            on:click={handleClose}
          >
            Cancel
          </button>
          <button 
            type="submit"
            class="galaxy-button"
            disabled={isLoading}
          >
            {#if isLoading}
              <span class="inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2"></span>
              Saving...
            {:else}
              {isEditing ? 'Update Invoice' : 'Create Invoice'}
            {/if}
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
