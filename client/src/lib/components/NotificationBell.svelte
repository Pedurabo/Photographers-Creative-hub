<script>
  import { onMount, onDestroy } from 'svelte';
  import { createEventDispatcher } from 'svelte';
  
  export let serverPort = 3000;
  export let user = null;
  export let authToken = '';
  
  const dispatch = createEventDispatcher();
  
  let notifications = [];
  let unreadCount = 0;
  let showDropdown = false;
  let loading = false;
  let error = null;
  
  // Polling interval for real-time updates
  let pollInterval;
  
  onMount(() => {
    if (user) {
      loadNotifications();
      // Poll for new notifications every 30 seconds
      pollInterval = setInterval(loadNotifications, 30000);
    }
  });
  
  onDestroy(() => {
    if (pollInterval) {
      clearInterval(pollInterval);
    }
  });
  
  async function loadNotifications() {
    if (!user) return;
    
    try {
      loading = true;
      error = null;
      
      const response = await fetch(`http://localhost:${serverPort}/api/notifications?limit=10&unreadOnly=true`, {
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        notifications = data.notifications || [];
        unreadCount = data.pagination?.total || 0;
      } else {
        error = 'Failed to load notifications';
      }
    } catch (err) {
      error = 'Failed to load notifications';
      console.error('Error loading notifications:', err);
    } finally {
      loading = false;
    }
  }
  
  async function markAsRead(notificationId) {
    try {
      const response = await fetch(`http://localhost:${serverPort}/api/notifications/${notificationId}/read`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        // Update local state
        const notification = notifications.find(n => n.id === notificationId);
        if (notification) {
          notification.read = true;
          unreadCount = Math.max(0, unreadCount - 1);
        }
      }
    } catch (err) {
      console.error('Error marking notification as read:', err);
    }
  }
  
  async function markAllAsRead() {
    try {
      const response = await fetch(`http://localhost:${serverPort}/api/notifications/read-all`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        notifications.forEach(n => n.read = true);
        unreadCount = 0;
      }
    } catch (err) {
      console.error('Error marking all notifications as read:', err);
    }
  }
  
  function handleNotificationClick(notification) {
    markAsRead(notification.id);
    
    // Navigate based on notification type
    if (notification.data?.projectId) {
      dispatch('navigate', { 
        type: 'project', 
        id: notification.data.projectId 
      });
    }
    
    showDropdown = false;
  }
  
  function toggleDropdown() {
    showDropdown = !showDropdown;
    if (showDropdown) {
      loadNotifications();
    }
  }
  
  function formatTimeAgo(timestamp) {
    const now = new Date();
    const time = new Date(timestamp);
    const diffInSeconds = Math.floor((now - time) / 1000);
    
    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    return `${Math.floor(diffInSeconds / 86400)}d ago`;
  }
  
  function getNotificationIcon(type) {
    switch (type) {
      case 'project_update': return '📋';
      case 'new_message': return '💬';
      case 'file_upload': return '📁';
      case 'invoice_update': return '💰';
      default: return '🔔';
    }
  }
</script>

<div class="notification-bell relative">
  <button 
    class="notification-button relative p-2 text-gray-600 hover:text-gray-800 transition-colors"
    on:click={toggleDropdown}
    aria-label="Notifications"
  >
    <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 17h5l-5 5v-5z"></path>
      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M9 11h.01M9 8h.01M15 11h.01M15 8h.01M15 14h.01M15 17h.01"></path>
    </svg>
    
    {#if unreadCount > 0}
      <span class="notification-badge absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
        {unreadCount > 99 ? '99+' : unreadCount}
      </span>
    {/if}
  </button>
  
  {#if showDropdown}
    <div class="notification-dropdown absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
      <div class="notification-header p-4 border-b border-gray-200 flex justify-between items-center">
        <h3 class="text-lg font-semibold text-gray-800">Notifications</h3>
        {#if unreadCount > 0}
          <button 
            class="text-sm text-blue-600 hover:text-blue-800"
            on:click={markAllAsRead}
          >
            Mark all read
          </button>
        {/if}
      </div>
      
      <div class="notification-list max-h-96 overflow-y-auto">
        {#if loading}
          <div class="p-4 text-center text-gray-500">
            <div class="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto"></div>
            <p class="mt-2">Loading notifications...</p>
          </div>
        {:else if error}
          <div class="p-4 text-center text-red-500">
            <p>{error}</p>
          </div>
        {:else if notifications.length === 0}
          <div class="p-4 text-center text-gray-500">
            <p>No notifications</p>
          </div>
        {:else}
          {#each notifications as notification (notification.id)}
            <div 
              class="notification-item p-4 border-b border-gray-100 hover:bg-gray-50 cursor-pointer transition-colors {notification.read ? 'opacity-75' : 'bg-blue-50'}"
              on:click={() => handleNotificationClick(notification)}
            >
              <div class="flex items-start space-x-3">
                <div class="notification-icon text-xl">
                  {getNotificationIcon(notification.type)}
                </div>
                <div class="notification-content flex-1">
                  <h4 class="font-medium text-gray-800 text-sm">
                    {notification.title}
                  </h4>
                  <p class="text-gray-600 text-sm mt-1">
                    {notification.message}
                  </p>
                  <p class="text-gray-400 text-xs mt-2">
                    {formatTimeAgo(notification.createdAt)}
                  </p>
                </div>
                {#if !notification.read}
                  <div class="notification-indicator w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
                {/if}
              </div>
            </div>
          {/each}
        {/if}
      </div>
      
      {#if notifications.length > 0}
        <div class="notification-footer p-3 border-t border-gray-200 text-center">
          <button 
            class="text-sm text-blue-600 hover:text-blue-800"
            on:click={() => dispatch('viewAll')}
          >
            View all notifications
          </button>
        </div>
      {/if}
    </div>
  {/if}
</div>

<style>
  .notification-bell {
    position: relative;
  }
  
  .notification-button {
    position: relative;
  }
  
  .notification-badge {
    min-width: 1.25rem;
  }
  
  .notification-dropdown {
    animation: slideDown 0.2s ease-out;
  }
  
  .notification-item {
    transition: all 0.2s ease;
  }
  
  .notification-item:hover {
    transform: translateX(2px);
  }
  
  @keyframes slideDown {
    from {
      opacity: 0;
      transform: translateY(-10px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
</style>
