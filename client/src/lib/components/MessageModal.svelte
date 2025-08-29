<script>
  import { createEventDispatcher, onMount } from 'svelte';
  const dispatch = createEventDispatcher();
  
  export let isOpen = false;
  export let project = null;
  export let messages = [];
  export let currentUser = null;
  
  let newMessage = '';
  let isLoading = false;
  let errorMessage = '';
  let messagesContainer;
  let isTyping = false;
  let typingTimeout;
  let unreadCount = 0;
  let showEmojiPicker = false;
  
  // Auto-scroll to bottom when new messages arrive
  $: if (messagesContainer && messages.length > 0 && isOpen) {
    setTimeout(() => {
      if (messagesContainer) {
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
      }
    }, 100);
  }
  
  function handleClose() {
    dispatch('close');
  }
  
  async function handleSendMessage() {
    if (!newMessage.trim() || !project) return;
    
    isLoading = true;
    errorMessage = '';
    
    try {
      const messageData = {
        projectId: project.id,
        message: newMessage.trim()
      };
      
      dispatch('sendMessage', messageData);
      newMessage = '';
      
    } catch (error) {
      errorMessage = 'Failed to send message: ' + error.message;
    } finally {
      isLoading = false;
    }
  }
  
  function handleKeydown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSendMessage();
    } else if (event.key === 'Escape') {
      handleClose();
    }
  }
  
  function formatDateTime(dateString) {
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }
  
  function isOwnMessage(message) {
    return message.senderId === currentUser?.id;
  }
  
  function handleTyping() {
    if (!isTyping) {
      isTyping = true;
      dispatch('typing', { isTyping: true });
    }
    
    clearTimeout(typingTimeout);
    typingTimeout = setTimeout(() => {
      isTyping = false;
      dispatch('typing', { isTyping: false });
    }, 1000);
  }
  
  function addEmoji(emoji) {
    newMessage += emoji;
    showEmojiPicker = false;
  }
  
  function markMessagesAsRead() {
    const unreadMessages = messages.filter(m => !m.read && !isOwnMessage(m));
    if (unreadMessages.length > 0) {
      dispatch('markAsRead', { messageIds: unreadMessages.map(m => m.id) });
    }
  }
  
  // Mark messages as read when modal opens
  $: if (isOpen && messages.length > 0) {
    setTimeout(markMessagesAsRead, 500);
  }
</script>

<svelte:window on:keydown={handleKeydown} />

{#if isOpen}
  <div class="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50" on:click={handleClose}>
    <div class="galaxy-panel p-6 w-full max-w-4xl max-h-[90vh] flex flex-col" on:click|stopPropagation>
      <!-- Header -->
      <div class="flex justify-between items-center mb-6">
        <div>
          <h3 class="text-xl font-semibold text-galaxy-text">
            Messages - {project?.title || 'Project'}
          </h3>
          <p class="text-galaxy-text-dim text-sm">
            {project?.photographerName || project?.clientName} • {messages.length} messages
            {#if unreadCount > 0}
              • <span class="text-red-400">{unreadCount} unread</span>
            {/if}
          </p>
        </div>
        <button 
          class="text-galaxy-text-dim hover:text-galaxy-text text-2xl"
          on:click={handleClose}
        >
          ×
        </button>
      </div>
      
      <!-- Messages Container -->
      <div 
        bind:this={messagesContainer}
        class="flex-1 overflow-y-auto mb-4 space-y-4 max-h-96"
      >
        {#if messages.length === 0}
          <div class="text-center py-8">
            <div class="text-4xl mb-4">💬</div>
            <h4 class="text-lg font-semibold text-galaxy-text mb-2">No Messages Yet</h4>
            <p class="text-galaxy-text-dim">Start the conversation by sending a message</p>
          </div>
        {:else}
          {#each messages as message}
            <div class="flex {isOwnMessage(message) ? 'justify-end' : 'justify-start'}">
              <div class="max-w-xs lg:max-w-md">
                <div class="p-3 rounded-lg {isOwnMessage(message) ? 'bg-galaxy-primary text-white' : 'bg-galaxy-dark/30 text-galaxy-text'}">
                  <div class="flex items-center gap-2 mb-1">
                    <span class="font-medium text-sm">
                      {message.senderName}
                    </span>
                    <span class="text-xs opacity-70">
                      {message.senderType}
                    </span>
                    {#if !message.read && !isOwnMessage(message)}
                      <span class="text-xs bg-red-500 text-white px-1 rounded">New</span>
                    {/if}
                  </div>
                  <p class="text-sm leading-relaxed">{message.message}</p>
                  <div class="text-xs opacity-70 mt-2">
                    {formatDateTime(message.timestamp)}
                  </div>
                </div>
              </div>
            </div>
          {/each}
        {/if}
      </div>
      
      <!-- Message Input -->
      <div class="border-t border-galaxy-primary/20 pt-4">
        {#if errorMessage}
          <div class="bg-red-900/20 border border-red-500/30 text-red-400 p-3 rounded mb-4">
            {errorMessage}
          </div>
        {/if}
        
        <div class="flex gap-3">
          <div class="flex-1 relative">
            <textarea 
              bind:value={newMessage}
              class="galaxy-input w-full h-20 resize-none pr-10"
              placeholder="Type your message here... (Press Enter to send, Shift+Enter for new line)"
              disabled={isLoading}
              on:input={handleTyping}
            ></textarea>
            
            <!-- Emoji Picker Button -->
            <button 
              class="absolute right-2 top-2 text-galaxy-text-dim hover:text-galaxy-text text-lg"
              on:click={() => showEmojiPicker = !showEmojiPicker}
              type="button"
            >
              😊
            </button>
            
            <!-- Emoji Picker -->
            {#if showEmojiPicker}
              <div class="absolute bottom-full right-0 mb-2 bg-galaxy-dark border border-galaxy-primary/20 rounded-lg p-2 grid grid-cols-8 gap-1">
                {#each ['😊', '😂', '❤️', '👍', '👎', '🎉', '🔥', '💯', '😍', '🤔', '😭', '😡', '🤗', '👋', '💪', '🙏'] as emoji}
                  <button 
                    class="text-lg hover:bg-galaxy-primary/20 rounded p-1"
                    on:click={() => addEmoji(emoji)}
                    type="button"
                  >
                    {emoji}
                  </button>
                {/each}
              </div>
            {/if}
          </div>
          
          <button 
            class="galaxy-button px-6 self-end"
            on:click={handleSendMessage}
            disabled={isLoading || !newMessage.trim()}
          >
            {#if isLoading}
              <span class="inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></span>
            {:else}
              Send
            {/if}
          </button>
        </div>
      </div>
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
