<script>
  import { onMount } from 'svelte';
  import UploadTemplate from './lib/components/UploadTemplate.svelte';
import UploadModal from './lib/components/UploadModal.svelte';
import FilePreview from './lib/components/FilePreview.svelte';
import ImageModal from './lib/components/ImageModal.svelte';
import ProjectModal from './lib/components/ProjectModal.svelte';
import MessageModal from './lib/components/MessageModal.svelte';
import InvoiceModal from './lib/components/InvoiceModal.svelte';
import NotificationBell from './lib/components/NotificationBell.svelte';
  import UserRoleSelector from './lib/components/UserRoleSelector.svelte';
  import UnifiedDashboard from './lib/components/UnifiedDashboard.svelte';
  
  let isLoggedIn = false;
  let userType = null;
  let user = null;
  let email = '';
  let password = '';
  let isLoading = false;
  let errorMessage = '';
  let authToken = '';
  let showRoleSelector = true;
  let showUnifiedDashboard = false;
  
  // Dashboard data
  let dashboardStats = {};
  let projects = [];
  let messages = [];
  let invoices = [];
  let portfolio = [];
  let sharedGallery = [];
  let isLoadingData = false;
  
     // UI state
   let activeTab = 'overview';
   let selectedProject = null;
   let newMessage = '';
   let showUploadModal = false;
   let showImageModal = false;
   let selectedImage = null;
   let selectedImageMetadata = null;
   let showProjectModal = false;
   let selectedProjectForEdit = null;
   let isEditingProject = false;
   let showMessageModal = false;
   let selectedProjectForMessage = null;
   let projectMessages = [];
   let showInvoiceModal = false;
   let selectedInvoiceForEdit = null;
   let isEditingInvoice = false;
   
   // Shared Gallery Filter
   let selectedProjectFilter = null;
   let filteredSharedGallery = [];
  
  // Mock user data for demo
  const mockUsers = {
    client: { email: 'client@example.com', password: 'client123', name: 'John Client' },
    photographer: { email: 'photographer@example.com', password: 'photo123', name: 'Sarah Photographer' }
  };
  
  // API base URL - will be dynamically set
  let API_BASE = 'http://localhost:3000/api';
  let serverPort = '3000'; // Global server port variable
  
  // Function to get server port from file or use default
  async function getServerPort() {
    try {
      const response = await fetch('/server-port.txt');
      if (response.ok) {
        const port = await response.text();
        return port.trim();
      }
    } catch (error) {
      console.log('Could not read server port file, using default');
    }
    return '3000';
  }
  
  // Initialize API_BASE with correct port
  async function initializeAPI() {
    const port = await getServerPort();
    serverPort = port; // Update global serverPort
    API_BASE = `http://localhost:${port}/api`;
    console.log(`API initialized with port: ${port}`);
  }
  
  // API functions
  async function apiCall(endpoint, options = {}) {
    const url = `${API_BASE}${endpoint}`;
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...(authToken && { 'Authorization': `Bearer ${authToken}` })
      },
      ...options
    };
    
    try {
      const response = await fetch(url, config);
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'API request failed');
      }
      
      return data;
    } catch (error) {
      console.error('API Error:', error);
      throw error;
    }
  }
  
  async function handleLogin() {
    isLoading = true;
    errorMessage = '';
    
    try {
      // For demo purposes, use mock authentication
      if (email === mockUsers.client.email && password === mockUsers.client.password) {
        userType = 'client';
        user = mockUsers.client;
        authToken = 'mock-jwt-token-client';
      } else if (email === mockUsers.photographer.email && password === mockUsers.photographer.password) {
        userType = 'photographer';
        user = mockUsers.photographer;
        authToken = 'mock-jwt-token-photographer';
      } else {
        throw new Error('Invalid email or password');
      }
      
      isLoggedIn = true;
      showRoleSelector = false;
      showUnifiedDashboard = true;
      localStorage.setItem('userType', userType);
      localStorage.setItem('userName', user.name);
      localStorage.setItem('authToken', authToken);
      
      // Load dashboard data
      await loadDashboardData();
      
    } catch (error) {
      errorMessage = error.message;
    } finally {
      isLoading = false;
    }
  }
  
  async function handleLogout() {
    isLoggedIn = false;
    userType = null;
    user = null;
    email = '';
    password = '';
    authToken = '';
    showRoleSelector = true;
    showUnifiedDashboard = false;
    projects = [];
    messages = [];
    invoices = [];
    dashboardStats = {};
    
    localStorage.removeItem('userType');
    localStorage.removeItem('userName');
    localStorage.removeItem('authToken');
  }
  
  function handleNotificationNavigate(event) {
    const { type, id } = event.detail;
    
    if (type === 'project') {
      // Find the project and switch to projects tab
      const project = projects.find(p => p.id === id);
      if (project) {
        activeTab = 'projects';
        selectedProject = project;
      }
    }
  }
  
  function handleViewAllNotifications() {
    // This could open a full notifications page
    console.log('View all notifications clicked');
  }

  function handleRoleSelection(event) {
    const { role } = event.detail;
    userType = role;
    user = {
      name: role === 'client' ? 'John Client' : 'Sarah Photographer',
      role: role,
      email: role === 'client' ? 'client@example.com' : 'photographer@example.com'
    };
    authToken = role === 'client' ? 'mock-jwt-token-client' : 'mock-jwt-token-photographer';
    
    showRoleSelector = false;
    showUnifiedDashboard = true;
    isLoggedIn = true;
    
    // Load dashboard data
    loadDashboardData();
  }

  function handleUnifiedDashboardAction(event) {
    const { action, data } = event.detail;
    
    switch (action) {
      case 'logout':
        handleLogout();
        break;
      case 'createProject':
        handleCreateProject();
        break;
      case 'viewProject':
        handleEditProject(data);
        break;
      case 'messageProject':
        handleOpenMessageModal(data);
        break;
      case 'uploadFiles':
        showUploadModal = true;
        break;
      case 'viewUpload':
        selectedImage = data;
        showImageModal = true;
        break;
      case 'viewMessage':
        // Find the project for this message
        const project = projects.find(p => p.id === data.projectId);
        if (project) {
          handleOpenMessageModal(project);
        }
        break;
      case 'createInvoice':
        handleCreateInvoice();
        break;
      case 'viewInvoice':
        handleEditInvoice(data);
        break;
      case 'payInvoice':
        handlePayInvoice(data);
        break;
      case 'messageClient':
        handleOpenMessageModal(data);
        break;
      case 'addToPortfolio':
        showUploadModal = true;
        break;
      case 'viewPortfolioItem':
        selectedImage = data;
        showImageModal = true;
        break;
      case 'addToSharedGallery':
        showUploadModal = true;
        break;
      case 'viewSharedGalleryItem':
        selectedImage = data;
        showImageModal = true;
        break;
    }
  }
  
  async function loadDashboardData() {
    isLoadingData = true;
    
    try {
      // Load dashboard statistics
      const statsResponse = await apiCall('/dashboard/stats');
      dashboardStats = statsResponse.stats;
      
      // Load projects
      const projectsResponse = await apiCall('/projects?limit=5');
      projects = projectsResponse.projects;
      

      
      // Load recent messages
      const messagesResponse = await apiCall('/messages?limit=10');
      messages = messagesResponse.messages;
      
      // Load invoices (for clients)
      if (userType === 'client') {
        const invoicesResponse = await apiCall('/invoices?limit=5');
        invoices = invoicesResponse.invoices;
      }
      
      // Load portfolio (for photographers)
      if (userType === 'photographer') {
        const portfolioResponse = await apiCall('/portfolio?limit=10');
        portfolio = portfolioResponse.portfolio;
      }
      
      // Load shared gallery
      const sharedGalleryResponse = await apiCall('/shared-gallery?limit=10');
      sharedGallery = sharedGalleryResponse.sharedGallery;
      
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      // Initialize with empty data instead of mock data
      dashboardStats = {
        totalProjects: 0,
        activeProjects: 0,
        completedProjects: 0,
        pendingProjects: 0,

        totalSpent: 0,
        pendingInvoices: 0
      };
      projects = [];
      messages = [];
      invoices = [];
      portfolio = [];
      sharedGallery = [];
    } finally {
      isLoadingData = false;
    }
  }
  
  
  
  function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }
  
  function formatDate(dateString) {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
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
  
  function getStatusColor(status) {
    switch (status) {
      case 'completed': return 'text-green-400';
      case 'in-progress': return 'text-blue-400';
      case 'pending': return 'text-yellow-400';
      case 'uploaded': return 'text-blue-400';
      case 'paid': return 'text-green-400';
      default: return 'text-gray-400';
    }
  }
  
  function getPriorityColor(priority) {
    switch (priority) {
      case 'high': return 'text-red-400';
      case 'medium': return 'text-yellow-400';
      case 'low': return 'text-green-400';
      default: return 'text-gray-400';
    }
  }
  
     async function handleOpenMessageModal(project) {
     selectedProjectForMessage = project;
     showMessageModal = true;
     
     // Load messages for this specific project
     try {
       const response = await apiCall(`/messages?projectId=${project.id}&limit=50`);
       projectMessages = response.messages || [];
     } catch (error) {
       console.error('Error loading project messages:', error);
       projectMessages = [];
     }
   }
   
   async function handleSendMessage(event) {
     const { projectId, message } = event.detail;
     
     try {
       const response = await apiCall('/messages', {
         method: 'POST',
         body: JSON.stringify({
           projectId: projectId,
           message: message
         })
       });
       
       // Add the new message to the project messages
       if (response.message) {
         projectMessages = [...projectMessages, response.message];
       }
       
       // Also add to general messages list
       messages.unshift({
         id: response.message?.id || messages.length + 1,
         senderName: user.name,
         senderType: userType,
         message: message,
         timestamp: new Date().toISOString(),
         read: false
       });
       
     } catch (error) {
       console.error('Error sending message:', error);
       throw error; // Re-throw so the modal can handle it
     }
   }
   
   function handleMessageModalClose() {
     showMessageModal = false;
     selectedProjectForMessage = null;
     projectMessages = [];
   }
  
  // Upload event handlers
  function handleFilesSelected(event) {
    console.log('Files selected:', event.detail.files);
  }
  
  function handleFilesRemoved(event) {
    console.log('File removed:', event.detail.index);
  }
  
           function handleUploadComplete(event) {
      console.log('Upload complete:', event.detail);
      
      const { serverResponse, uploadType } = event.detail;
      
      if (serverResponse) {
        if (uploadType === 'portfolio' && serverResponse.portfolio) {
          // Add portfolio items with enhanced file management data
          const portfolioItems = serverResponse.portfolio.map(item => ({
            id: item.id,
            fileName: item.fileName,
            originalName: item.originalName,
            filePath: item.filePath,
            thumbnailPath: item.thumbnailPath,
            fileSize: item.fileSize,
            fileType: item.fileType,
            url: item.url,
            storageType: item.storageType,
            uploadDate: item.uploadDate,
            title: item.title,
            description: item.description,
            category: item.category,
            tags: item.tags,
            isPublic: item.isPublic,
            featured: item.featured,
            metadata: item.metadata || {}
          }));
          
          portfolio = [...portfolioItems, ...portfolio];
        } else if (uploadType === 'shared-gallery' && serverResponse.sharedGallery) {
          // Add shared gallery items with enhanced file management data
          const galleryItems = serverResponse.sharedGallery.map(item => ({
            id: item.id,
            fileName: item.fileName,
            originalName: item.originalName,
            filePath: item.filePath,
            thumbnailPath: item.thumbnailPath,
            fileSize: item.fileSize,
            fileType: item.fileType,
            url: item.url,
            storageType: item.storageType,
            uploadDate: item.uploadDate,
            title: item.title,
            description: item.description,
            uploadedBy: item.uploadedBy,
            status: item.status,
            tags: item.tags,
            metadata: item.metadata || {}
          }));
          
          sharedGallery = [...galleryItems, ...sharedGallery];
        } else if (serverResponse.uploads) {
          // Add regular uploads with enhanced file management data
          const uploadedFiles = serverResponse.uploads.map(upload => ({
            id: upload.id,
            fileName: upload.fileName,
            originalName: upload.originalName,
            filePath: upload.filePath,
            thumbnailPath: upload.thumbnailPath,
            fileSize: upload.fileSize,
            fileType: upload.fileType,
            url: upload.url,
            storageType: upload.storageType,
            uploadDate: upload.uploadDate,
            status: upload.status,
            description: upload.description,
            tags: upload.tags,
            metadata: upload.metadata || {}
          }));
          

        }
      } else {

      }
      
      showUploadModal = false;
    }
  
  // File preview event handlers
  function handlePreviewClick(event) {
    selectedImage = event.detail.file;
    selectedImageMetadata = event.detail.metadata;
    showImageModal = true;
  }
  
     function handleFileDownload(event) {
     const file = event.detail.file;
     console.log('Downloading file:', file.name);
     
     if (file.filePath) {
       // Real uploaded file - create download link
       const serverPort = API_BASE.replace('http://localhost:', '').replace('/api', '');
       const downloadUrl = `http://localhost:${serverPort}/${file.filePath}`;
       const link = document.createElement('a');
       link.href = downloadUrl;
       link.download = file.originalName || file.fileName || file.name;
       document.body.appendChild(link);
       link.click();
       document.body.removeChild(link);
     } else if (file instanceof File) {
       // Local file - create object URL
       const url = URL.createObjectURL(file);
       const link = document.createElement('a');
       link.href = url;
       link.download = file.name;
       document.body.appendChild(link);
       link.click();
       document.body.removeChild(link);
       URL.revokeObjectURL(url);
     }
   }
  
     async function handleFileDelete(event) {
     const file = event.detail.file;
     console.log('Deleting file:', file.originalName || file.fileName || file.name || 'Unknown file');
     
     if (file.id && file.filePath) {
       // Real uploaded file - delete from server
       try {
         let endpoint = '';
         
         // Determine the correct endpoint based on the file type
         if (file.projectId && (file.uploadedBy === 'client' || file.uploadedBy === 'photographer')) {
           // This is a shared gallery item
           endpoint = `${API_BASE}/shared-gallery/${file.id}`;
         } else {
           // This is a regular upload
           endpoint = `${API_BASE}/uploads/${file.id}`;
         }
         
         const response = await fetch(endpoint, {
           method: 'DELETE',
           headers: {
             'Authorization': `Bearer ${authToken}`
           }
         });
         
         if (response.ok) {
           // Remove from appropriate local state
           if (file.projectId && (file.uploadedBy === 'client' || file.uploadedBy === 'photographer')) {
             // Remove from shared gallery
             sharedGallery = sharedGallery.filter(item => item.id !== file.id);
           }
           
           // Also remove from portfolio if it exists there
           if (portfolio) {
             portfolio = portfolio.filter(item => item.id !== file.id);
           }
         } else {
           console.error('Failed to delete file from server');
         }
       } catch (error) {
         console.error('Error deleting file:', error);
       }
     }
   }
   
   function handleImageModalClose() {
     showImageModal = false;
     selectedImage = null;
     selectedImageMetadata = null;
   }
   
       function handleImageSaved(event) {
      const { destination, result } = event.detail;
      console.log(`Image saved to ${destination}:`, result);
      
      // Refresh the appropriate data based on destination
      if (destination === 'shared-gallery') {
        loadSharedGallery();
      } else if (destination === 'portfolio') {
        loadPortfolio();
      }
    }
    
    // Load shared gallery data
    async function loadSharedGallery() {
      try {
        const response = await apiCall('/shared-gallery?limit=10');
        sharedGallery = response.sharedGallery;
      } catch (error) {
        console.error('Error loading shared gallery:', error);
        sharedGallery = [];
      }
    }
    
    // Load portfolio data
    async function loadPortfolio() {
      try {
        const response = await apiCall('/portfolio?limit=10');
        portfolio = response.portfolio;
      } catch (error) {
        console.error('Error loading portfolio:', error);
        portfolio = [];
      }
    }
   
   // Project management functions
   function handleCreateProject() {
     isEditingProject = false;
     selectedProjectForEdit = null;
     showProjectModal = true;
   }
   
   function handleEditProject(project) {
     isEditingProject = true;
     selectedProjectForEdit = project;
     showProjectModal = true;
   }
   
   async function handleProjectSubmit(event) {
     const { project: projectData, isEditing } = event.detail;
     
     try {
       if (isEditing) {
         // Update existing project
         await apiCall(`/projects/${projectData.id}`, {
           method: 'PUT',
           body: JSON.stringify(projectData)
         });
         
         // Update local state
         const projectIndex = projects.findIndex(p => p.id === projectData.id);
         if (projectIndex !== -1) {
           projects[projectIndex] = { ...projects[projectIndex], ...projectData };
           projects = [...projects]; // Trigger reactivity
         }
       } else {
         // Create new project
         const response = await apiCall('/projects', {
           method: 'POST',
           body: JSON.stringify(projectData)
         });
         
         // Add to local state
         projects = [response.project, ...projects];
       }
       
       showProjectModal = false;
       selectedProjectForEdit = null;
       isEditingProject = false;
       
       // Refresh dashboard stats
       await loadDashboardData();
       
     } catch (error) {
       console.error('Error saving project:', error);
     }
   }
   
       function handleProjectModalClose() {
      showProjectModal = false;
      selectedProjectForEdit = null;
      isEditingProject = false;
    }
    
    async function handleDeleteProject(projectId) {
      if (!confirm('Are you sure you want to delete this project? This action cannot be undone.')) {
        return;
      }
    
      try {
        await apiCall(`/projects/${projectId}`, {
          method: 'DELETE'
        });
        
        // Remove from local state
        projects = projects.filter(p => p.id !== projectId);
        
        // Refresh dashboard stats
        await loadDashboardData();
        
      } catch (error) {
        console.error('Error deleting project:', error);
      }
    }
    
    // Invoice management functions
    function handleCreateInvoice() {
      isEditingInvoice = false;
      selectedInvoiceForEdit = null;
      showInvoiceModal = true;
    }
    
    function handleEditInvoice(invoice) {
      isEditingInvoice = true;
      selectedInvoiceForEdit = invoice;
      showInvoiceModal = true;
    }
    
    async function handleInvoiceSubmit(event) {
      const { invoice: invoiceData, isEditing } = event.detail;
      
      try {
        if (isEditing) {
          // Update existing invoice
          await apiCall(`/invoices/${invoiceData.id}`, {
            method: 'PUT',
            body: JSON.stringify(invoiceData)
          });
          
          // Update local state
          const invoiceIndex = invoices.findIndex(i => i.id === invoiceData.id);
          if (invoiceIndex !== -1) {
            invoices[invoiceIndex] = { ...invoices[invoiceIndex], ...invoiceData };
            invoices = [...invoices]; // Trigger reactivity
          }
        } else {
          // Create new invoice
          const response = await apiCall('/invoices', {
            method: 'POST',
            body: JSON.stringify(invoiceData)
          });
          
          // Add to local state
          invoices = [response.invoice, ...invoices];
        }
        
        showInvoiceModal = false;
        selectedInvoiceForEdit = null;
        isEditingInvoice = false;
        
        // Refresh dashboard stats
        await loadDashboardData();
        
      } catch (error) {
        console.error('Error saving invoice:', error);
      }
    }
    
    function handleInvoiceModalClose() {
      showInvoiceModal = false;
      selectedInvoiceForEdit = null;
      isEditingInvoice = false;
    }
    
    function handleUploadModalClose() {
      showUploadModal = false;
    }
    
    async function handleDeleteInvoice(invoiceId) {
      if (!confirm('Are you sure you want to delete this invoice? This action cannot be undone.')) {
        return;
      }
      
      try {
        await apiCall(`/invoices/${invoiceId}`, {
          method: 'DELETE'
        });
        
        // Remove from local state
        invoices = invoices.filter(i => i.id !== invoiceId);
        
        // Refresh dashboard stats
        await loadDashboardData();
        
      } catch (error) {
        console.error('Error deleting invoice:', error);
      }
    }
    
    async function handlePayInvoice(invoiceId) {
      try {
        await apiCall(`/invoices/${invoiceId}/pay`, {
          method: 'PATCH'
        });
        
        // Update local state
        const invoiceIndex = invoices.findIndex(i => i.id === invoiceId);
        if (invoiceIndex !== -1) {
          invoices[invoiceIndex].status = 'paid';
          invoices[invoiceIndex].paidDate = new Date().toISOString();
          invoices = [...invoices]; // Trigger reactivity
        }
        
        // Refresh dashboard stats
        await loadDashboardData();
        
      } catch (error) {
        console.error('Error paying invoice:', error);
      }
    }
   
   function createMockImageUrl(fileName) {
     // Create a canvas-based mock image
     const canvas = document.createElement('canvas');
     canvas.width = 400;
     canvas.height = 300;
     const ctx = canvas.getContext('2d');
     
     // Background gradient
     const gradient = ctx.createLinearGradient(0, 0, 400, 300);
     gradient.addColorStop(0, '#1a1a2e');
     gradient.addColorStop(1, '#16213e');
     ctx.fillStyle = gradient;
     ctx.fillRect(0, 0, 400, 300);
     
     // Border
     ctx.strokeStyle = '#4a90e2';
     ctx.lineWidth = 3;
     ctx.strokeRect(15, 15, 370, 270);
     
     // Icon
     ctx.fillStyle = '#4a90e2';
     ctx.font = '64px Arial';
     ctx.textAlign = 'center';
     ctx.fillText('📷', 200, 140);
     
     // File name
     ctx.fillStyle = '#ffffff';
     ctx.font = '16px Arial';
     ctx.fillText(fileName, 200, 190);
     
     // Status
     ctx.fillStyle = '#4a90e2';
     ctx.font = '14px Arial';
     ctx.fillText('Mock Preview', 200, 220);
     
     return canvas.toDataURL();
   }
  
     // Reactive statement to filter shared gallery based on selected project
   $: {
     if (selectedProjectFilter) {
       filteredSharedGallery = sharedGallery.filter(item => 
         item.projectId === selectedProjectFilter
       );
     } else {
       filteredSharedGallery = sharedGallery;
     }
   }
   
   // Function to handle tab changes and reset filters
   function handleTabChange(newTab) {
     activeTab = newTab;
     // Reset project filter when switching away from shared gallery
     if (newTab !== 'shared-gallery') {
       selectedProjectFilter = null;
     }
   }
   
   // Function to handle project filter change
   function handleProjectFilterChange() {
     // The reactive statement will automatically update filteredSharedGallery
     console.log('Project filter changed to:', selectedProjectFilter);
   }
   
   // Function to handle project click from overview
   function handleProjectClick(project) {
     console.log('Project clicked:', project);
     // Set the project filter to the clicked project
     selectedProjectFilter = project.id;
     // Switch to shared gallery tab to show the project's portfolio
     handleTabChange('shared-gallery');
   }
   
   onMount(async () => {
     // Initialize API with correct server port
     await initializeAPI();
     
     const savedUserType = localStorage.getItem('userType');
     const savedAuthToken = localStorage.getItem('authToken');
     
     if (savedUserType && savedAuthToken) {
       userType = savedUserType;
       user = { name: localStorage.getItem('userName') };
       authToken = savedAuthToken;
       isLoggedIn = true;
       loadDashboardData();
     }
   });
</script>

<svelte:head>
  <title>Photographers Creative Hub</title>
</svelte:head>

<div class="galaxy-bg"></div>

{#if !isLoggedIn}
  <!-- Login Form -->
  <div class="min-h-screen flex items-center justify-center p-4">
    <div class="galaxy-panel p-8 w-full max-w-md">
      <div class="text-center mb-8">
        <h1 class="text-3xl font-bold text-galaxy-text mb-2">
          Photographers Creative Hub
        </h1>
        <p class="text-galaxy-text-dim">
          Capture the universe, one frame at a time
        </p>
      </div>
      
      <form on:submit|preventDefault={handleLogin} class="space-y-6">
        <div>
          <label for="email" class="block text-sm font-medium text-galaxy-text mb-2">
            Email
          </label>
          <input 
            type="email" 
            id="email" 
            bind:value={email} 
            class="galaxy-input w-full" 
            placeholder="Enter your email"
            required
          />
        </div>
        
        <div>
          <label for="password" class="block text-sm font-medium text-galaxy-text mb-2">
            Password
          </label>
          <input 
            type="password" 
            id="password" 
            bind:value={password} 
            class="galaxy-input w-full" 
            placeholder="Enter your password"
            required
          />
        </div>
        
        {#if errorMessage}
          <div class="bg-red-900/20 border border-red-500/30 text-red-400 p-3 rounded">
            {errorMessage}
          </div>
        {/if}
        
        <button 
          type="submit" 
          class="galaxy-button w-full" 
          disabled={isLoading}
        >
          {#if isLoading}
            <span class="inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2"></span>
            Logging in...
          {:else}
            Login
          {/if}
        </button>
      </form>
      
      <div class="mt-8 pt-6 border-t border-galaxy-primary/20">
        <h3 class="text-galaxy-text font-medium mb-3">Demo Credentials:</h3>
        <div class="space-y-2 text-sm text-galaxy-text-dim">
          <div><strong>Client:</strong> client@example.com / client123</div>
          <div><strong>Photographer:</strong> photographer@example.com / photo123</div>
        </div>
      </div>
    </div>
  </div>
{:else}
  <!-- Dashboard -->
  <div class="min-h-screen">
    <!-- Header -->
    <header class="galaxy-panel p-6 mb-8">
      <div class="flex justify-between items-center">
        <div>
          <h1 class="text-2xl font-bold text-galaxy-text">
            Photographers Creative Hub
          </h1>
          <p class="text-galaxy-text-dim">
            Welcome back, {user.name}
          </p>
        </div>
        <div class="flex items-center gap-4">
          <NotificationBell {serverPort} {user} {authToken} on:navigate={handleNotificationNavigate} on:viewAll={handleViewAllNotifications} />
          <span class="text-galaxy-text-dim">
            {userType === 'client' ? 'Client' : 'Photographer'}
          </span>
          <button on:click={handleLogout} class="galaxy-button">
            Logout
          </button>
        </div>
      </div>
    </header>
    
         <!-- Navigation Tabs -->
     <div class="container mx-auto px-6 mb-8">
       <div class="flex space-x-1 bg-galaxy-dark/50 rounded-lg p-1">
         <button 
           class="flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors {activeTab === 'overview' ? 'bg-galaxy-primary text-white' : 'text-galaxy-text-dim hover:text-galaxy-text'}"
           on:click={() => handleTabChange('overview')}
         >
           Overview
         </button>
         <button 
           class="flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors {activeTab === 'projects' ? 'bg-galaxy-primary text-white' : 'text-galaxy-text-dim hover:text-galaxy-text'}"
           on:click={() => handleTabChange('projects')}
         >
           Projects
         </button>

         <button 
           class="flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors {activeTab === 'messages' ? 'bg-galaxy-primary text-white' : 'text-galaxy-text-dim hover:text-galaxy-text'}"
           on:click={() => handleTabChange('messages')}
         >
           Messages
         </button>
         {#if userType === 'client'}
           <button 
             class="flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors {activeTab === 'invoices' ? 'bg-galaxy-primary text-white' : 'text-galaxy-text-dim hover:text-galaxy-text'}"
             on:click={() => handleTabChange('invoices')}
           >
             Invoices
           </button>
         {/if}
         <button 
           class="flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors {activeTab === 'shared-gallery' ? 'bg-galaxy-primary text-white' : 'text-galaxy-text-dim hover:text-galaxy-text'}"
           on:click={() => handleTabChange('shared-gallery')}
         >
           Shared Gallery
         </button>
         {#if userType === 'photographer'}
           <button 
             class="flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors {activeTab === 'portfolio' ? 'bg-galaxy-primary text-white' : 'text-galaxy-text-dim hover:text-galaxy-text'}"
             on:click={() => handleTabChange('portfolio')}
           >
             Portfolio
           </button>
         {/if}
       </div>
     </div>
    
    <!-- Dashboard Content -->
    <main class="container mx-auto px-6 pb-8">
      {#if isLoadingData}
        <div class="flex justify-center items-center py-12">
          <div class="text-galaxy-text">
            <span class="inline-block w-8 h-8 border-2 border-galaxy-primary border-t-transparent rounded-full animate-spin mr-3"></span>
            Loading dashboard data...
          </div>
        </div>
      {:else}
        {#if activeTab === 'overview'}
          <!-- Overview Tab -->
          <div class="space-y-8">
            <!-- Stats Cards -->
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div class="galaxy-panel p-6 hover:shadow-lg transition-all duration-300">
                <div class="flex items-center justify-between">
                  <div>
                    <p class="text-galaxy-text-dim text-sm font-medium mb-1">Total Projects</p>
                    <p class="text-3xl font-bold text-galaxy-accent">{dashboardStats.totalProjects || 0}</p>
                    <p class="text-xs text-galaxy-text-dim mt-1">All time projects</p>
                  </div>
                  <div class="w-14 h-14 bg-galaxy-primary/20 rounded-xl flex items-center justify-center">
                    <span class="text-2xl">📸</span>
                  </div>
                </div>
              </div>
              
              <div class="galaxy-panel p-6 hover:shadow-lg transition-all duration-300">
                <div class="flex items-center justify-between">
                  <div>
                    <p class="text-galaxy-text-dim text-sm font-medium mb-1">Active Projects</p>
                    <p class="text-3xl font-bold text-blue-400">{dashboardStats.activeProjects || 0}</p>
                    <p class="text-xs text-galaxy-text-dim mt-1">Currently in progress</p>
                  </div>
                  <div class="w-14 h-14 bg-blue-500/20 rounded-xl flex items-center justify-center">
                    <span class="text-2xl">🔄</span>
                  </div>
                </div>
              </div>
              
              {#if userType === 'client'}
                <div class="galaxy-panel p-6 hover:shadow-lg transition-all duration-300">
                  <div class="flex items-center justify-between">
                    <div>
                      <p class="text-galaxy-text-dim text-sm font-medium mb-1">Total Spent</p>
                      <p class="text-3xl font-bold text-purple-400">${dashboardStats.totalSpent || 0}</p>
                      <p class="text-xs text-galaxy-text-dim mt-1">Total investment</p>
                    </div>
                    <div class="w-14 h-14 bg-purple-500/20 rounded-xl flex items-center justify-center">
                      <span class="text-2xl">💰</span>
                    </div>
                  </div>
                </div>
                
                <div class="galaxy-panel p-6 hover:shadow-lg transition-all duration-300">
                  <div class="flex items-center justify-between">
                    <div>
                      <p class="text-galaxy-text-dim text-sm font-medium mb-1">Pending Invoices</p>
                      <p class="text-3xl font-bold text-yellow-400">{dashboardStats.pendingInvoices || 0}</p>
                      <p class="text-xs text-galaxy-text-dim mt-1">Awaiting payment</p>
                    </div>
                    <div class="w-14 h-14 bg-yellow-500/20 rounded-xl flex items-center justify-center">
                      <span class="text-2xl">📋</span>
                    </div>
                  </div>
                </div>
              {:else}
                <div class="galaxy-panel p-6 hover:shadow-lg transition-all duration-300">
                  <div class="flex items-center justify-between">
                    <div>
                      <p class="text-galaxy-text-dim text-sm font-medium mb-1">Completed</p>
                      <p class="text-3xl font-bold text-green-400">{dashboardStats.completedProjects || 0}</p>
                      <p class="text-xs text-galaxy-text-dim mt-1">Successfully delivered</p>
                    </div>
                    <div class="w-14 h-14 bg-green-500/20 rounded-xl flex items-center justify-center">
                      <span class="text-2xl">✅</span>
                    </div>
                  </div>
                </div>
                
                <div class="galaxy-panel p-6 hover:shadow-lg transition-all duration-300">
                  <div class="flex items-center justify-between">
                    <div>
                      <p class="text-galaxy-text-dim text-sm font-medium mb-1">Portfolio Items</p>
                      <p class="text-3xl font-bold text-indigo-400">{portfolio.length || 0}</p>
                      <p class="text-xs text-galaxy-text-dim mt-1">Showcase pieces</p>
                    </div>
                    <div class="w-14 h-14 bg-indigo-500/20 rounded-xl flex items-center justify-center">
                      <span class="text-2xl">🎨</span>
                    </div>
                  </div>
                </div>
              {/if}
            </div>
            
            <!-- Recent Activity -->
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <!-- Recent Projects -->
              <div class="galaxy-panel p-6">
                <div class="flex items-center justify-between mb-6">
                  <h2 class="text-xl font-semibold text-galaxy-text">Recent Projects</h2>
                                     <button 
                     class="text-sm text-galaxy-primary hover:text-galaxy-accent transition-colors"
                     on:click={() => handleTabChange('projects')}
                   >
                     View All →
                   </button>
                </div>
                <div class="space-y-4">
                  {#if projects.length === 0}
                    <div class="text-center py-8">
                      <div class="text-4xl mb-2">📸</div>
                      <p class="text-galaxy-text-dim text-sm">No projects yet</p>
                    </div>
                  {:else}
                    {#each projects.slice(0, 3) as project}
                      <div 
                        class="p-4 bg-galaxy-dark/30 rounded-lg border border-galaxy-primary/10 hover:border-galaxy-primary/30 transition-all duration-300 hover:shadow-md cursor-pointer group"
                        on:click={() => handleProjectClick(project)}
                      >
                        <div class="flex items-start justify-between">
                          <div class="flex-1">
                            <h3 class="text-galaxy-text font-semibold mb-1 group-hover:text-galaxy-primary transition-colors">{project.title}</h3>
                            <p class="text-galaxy-text-dim text-sm mb-3 line-clamp-2">{project.description}</p>
                            <div class="flex items-center gap-3 text-xs">
                              <span class="px-2 py-1 rounded-full bg-galaxy-primary/20 text-galaxy-primary font-medium">
                                {project.status}
                              </span>
                              <span class="px-2 py-1 rounded-full bg-galaxy-secondary/20 text-galaxy-secondary font-medium">
                                {project.priority}
                              </span>
                              <span class="text-galaxy-text-dim">${project.budget}</span>
                            </div>
                          </div>
                          <div class="text-right ml-4">
                            <p class="text-galaxy-text-dim text-xs mb-1">Due</p>
                            <p class="text-galaxy-text text-sm font-medium">{formatDate(project.dueDate)}</p>
                            <div class="mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                              <span class="text-xs text-galaxy-primary">Click to view portfolio →</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    {/each}
                  {/if}
                </div>
              </div>
              
              <!-- Recent Messages -->
              <div class="galaxy-panel p-6">
                <div class="flex items-center justify-between mb-6">
                  <h2 class="text-xl font-semibold text-galaxy-text">Recent Messages</h2>
                                     <button 
                     class="text-sm text-galaxy-primary hover:text-galaxy-accent transition-colors"
                     on:click={() => handleTabChange('messages')}
                   >
                     View All →
                   </button>
                </div>
                <div class="space-y-4">
                  {#if messages.length === 0}
                    <div class="text-center py-8">
                      <div class="text-4xl mb-2">💬</div>
                      <p class="text-galaxy-text-dim text-sm">No messages yet</p>
                    </div>
                  {:else}
                    {#each messages.slice(0, 3) as message}
                      <div class="p-4 bg-galaxy-dark/30 rounded-lg border border-galaxy-primary/10 hover:border-galaxy-primary/30 transition-all duration-300 hover:shadow-md">
                        <div class="flex items-start justify-between">
                          <div class="flex-1">
                            <div class="flex items-center gap-2 mb-2">
                              <span class="text-galaxy-text font-semibold">{message.senderName}</span>
                              <span class="text-xs px-2 py-1 rounded-full bg-galaxy-primary/20 text-galaxy-primary font-medium">
                                {message.senderType}
                              </span>
                              {#if !message.read && message.senderId !== user?.id}
                                <span class="text-xs px-2 py-1 rounded-full bg-red-500/20 text-red-400 font-medium">
                                  New
                                </span>
                              {/if}
                            </div>
                            <p class="text-galaxy-text-dim text-sm line-clamp-2 mb-2">{message.message}</p>
                            <div class="flex items-center gap-2 text-xs text-galaxy-text-dim">
                              <span>📋 {projects.find(p => p.id === message.projectId)?.title || 'Unknown Project'}</span>
                            </div>
                          </div>
                          <div class="text-right ml-4">
                            <p class="text-galaxy-text-dim text-xs">{formatDateTime(message.timestamp)}</p>
                          </div>
                        </div>
                      </div>
                    {/each}
                  {/if}
                </div>
              </div>
            </div>
            
            <!-- Quick Actions -->
            <div class="galaxy-panel p-6">
              <h2 class="text-xl font-semibold text-galaxy-text mb-6">Quick Actions</h2>
              <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <button 
                  class="p-4 bg-galaxy-primary/10 border border-galaxy-primary/20 rounded-lg hover:bg-galaxy-primary/20 hover:border-galaxy-primary/40 transition-all duration-300 text-left group"
                  on:click={handleCreateProject}
                >
                  <div class="flex items-center gap-3">
                    <div class="w-10 h-10 bg-galaxy-primary/20 rounded-lg flex items-center justify-center group-hover:bg-galaxy-primary/30 transition-colors">
                      <span class="text-xl">📸</span>
                    </div>
                    <div>
                      <p class="text-galaxy-text font-semibold">New Project</p>
                      <p class="text-galaxy-text-dim text-xs">Create a new photography project</p>
                    </div>
                  </div>
                </button>
                
                <button 
                  class="p-4 bg-galaxy-primary/10 border border-galaxy-primary/20 rounded-lg hover:bg-galaxy-primary/20 hover:border-galaxy-primary/40 transition-all duration-300 text-left group"
                  on:click={() => showUploadModal = true}
                >
                  <div class="flex items-center gap-3">
                    <div class="w-10 h-10 bg-galaxy-primary/20 rounded-lg flex items-center justify-center group-hover:bg-galaxy-primary/30 transition-colors">
                      <span class="text-xl">📁</span>
                    </div>
                    <div>
                      <p class="text-galaxy-text font-semibold">Upload Photos</p>
                      <p class="text-galaxy-text-dim text-xs">Add photos to shared gallery</p>
                    </div>
                  </div>
                </button>
                
                                 <button 
                   class="p-4 bg-galaxy-primary/10 border border-galaxy-primary/20 rounded-lg hover:bg-galaxy-primary/20 hover:border-galaxy-primary/40 transition-all duration-300 text-left group"
                   on:click={() => handleTabChange('messages')}
                 >
                  <div class="flex items-center gap-3">
                    <div class="w-10 h-10 bg-galaxy-primary/20 rounded-lg flex items-center justify-center group-hover:bg-galaxy-primary/30 transition-colors">
                      <span class="text-xl">💬</span>
                    </div>
                    <div>
                      <p class="text-galaxy-text font-semibold">Send Message</p>
                      <p class="text-galaxy-text-dim text-xs">Contact your project partner</p>
                    </div>
                  </div>
                </button>
              </div>
            </div>
          </div>
                 {:else if activeTab === 'projects'}
           <!-- Projects Tab -->
           <div class="galaxy-panel p-6">
             <div class="flex justify-between items-center mb-6">
               <h2 class="text-xl font-semibold text-galaxy-text">All Projects</h2>
               <button class="galaxy-button" on:click={handleCreateProject}>
                 <span class="mr-2">+</span> New Project
               </button>
             </div>
             
             {#if projects.length === 0}
               <div class="text-center py-12">
                 <div class="text-6xl mb-4">📸</div>
                 <h3 class="text-xl font-semibold text-galaxy-text mb-2">No Projects Yet</h3>
                 <p class="text-galaxy-text-dim mb-6">Create your first project to get started</p>
                 <button class="galaxy-button" on:click={handleCreateProject}>
                   Create Your First Project
                 </button>
               </div>
             {:else}
               <div class="space-y-4">
                 {#each projects as project}
                   <div class="p-4 bg-galaxy-dark/30 rounded-lg border border-galaxy-primary/20 hover:border-galaxy-primary/40 transition-colors">
                     <div class="flex items-center justify-between">
                       <div class="flex-1">
                         <div class="flex items-center gap-3 mb-2">
                           <h3 class="text-lg font-semibold text-galaxy-text">{project.title}</h3>
                           <span class="text-xs px-2 py-1 rounded-full {getStatusColor(project.status)} bg-opacity-20">
                             {project.status}
                           </span>
                           <span class="text-xs px-2 py-1 rounded-full {getPriorityColor(project.priority)} bg-opacity-20">
                             {project.priority}
                           </span>
                         </div>
                         <p class="text-galaxy-text-dim mb-2 line-clamp-2">{project.description}</p>
                         <div class="flex items-center gap-4 text-sm text-galaxy-text-dim">
                           <span>📅 Due: {formatDate(project.dueDate)}</span>
                           <span>💰 Budget: ${project.budget}</span>
                           <span>👤 {project.photographerName}</span>
                         </div>
                         {#if project.tags && project.tags.length > 0}
                           <div class="flex items-center gap-2 mt-2">
                             {#each project.tags.slice(0, 3) as tag}
                               <span class="text-xs px-2 py-1 rounded-full bg-galaxy-secondary/20 text-galaxy-secondary">
                                 {tag}
                               </span>
                             {/each}
                             {#if project.tags.length > 3}
                               <span class="text-xs text-galaxy-text-dim">+{project.tags.length - 3} more</span>
                             {/if}
                           </div>
                         {/if}
                       </div>
                       <div class="flex items-center gap-2">
                         <button 
                           class="galaxy-button text-sm"
                           on:click={() => handleEditProject(project)}
                         >
                           Edit
                         </button>
                         <button 
                           class="galaxy-button text-sm bg-red-600 hover:bg-red-700"
                           on:click={() => handleDeleteProject(project.id)}
                         >
                           Delete
                         </button>
                                                   <button 
                            class="galaxy-button text-sm"
                            on:click={() => handleOpenMessageModal(project)}
                          >
                            Message
                          </button>
                       </div>
                     </div>
                   </div>
                 {/each}
               </div>
             {/if}
           </div>

                 {:else if activeTab === 'messages'}
           <!-- Messages Tab -->
           <div class="galaxy-panel p-6">
             <div class="flex justify-between items-center mb-6">
               <h2 class="text-xl font-semibold text-galaxy-text">Messages</h2>
               <button 
                 class="galaxy-button"
                 on:click={() => handleOpenMessageModal(projects[0])}
                 disabled={projects.length === 0}
               >
                 New Message
               </button>
             </div>
             
             {#if messages.length === 0}
               <div class="text-center py-12">
                 <div class="text-6xl mb-4">💬</div>
                 <h3 class="text-xl font-semibold text-galaxy-text mb-2">No Messages Yet</h3>
                 <p class="text-galaxy-text-dim mb-6">Start a conversation with your project partner</p>
                 {#if projects.length > 0}
                   <button 
                     class="galaxy-button"
                     on:click={() => handleOpenMessageModal(projects[0])}
                   >
                     Send First Message
                   </button>
                 {/if}
               </div>
             {:else}
               <div class="space-y-4">
                 {#each messages as message}
                   <div 
                     class="p-4 bg-galaxy-dark/30 rounded-lg border border-galaxy-primary/20 hover:border-galaxy-primary/40 transition-colors cursor-pointer" 
                     role="button"
                     tabindex="0"
                     on:click={() => {
                       // Find the project this message belongs to
                       const project = projects.find(p => p.id === message.projectId);
                       if (project) {
                         handleOpenMessageModal(project);
                       }
                     }}
                     on:keydown={(e) => {
                       if (e.key === 'Enter' || e.key === ' ') {
                         e.preventDefault();
                         const project = projects.find(p => p.id === message.projectId);
                         if (project) {
                           handleOpenMessageModal(project);
                         }
                       }
                     }}
                   >
                     <div class="flex items-start justify-between">
                       <div class="flex-1">
                         <div class="flex items-center gap-2 mb-2">
                           <span class="text-galaxy-text font-medium">{message.senderName}</span>
                           <span class="text-xs px-2 py-1 rounded-full bg-galaxy-primary/20 text-galaxy-primary">
                             {message.senderType}
                           </span>
                           {#if !message.read && message.senderId !== user?.id}
                             <span class="text-xs px-2 py-1 rounded-full bg-red-500/20 text-red-400">
                               New
                             </span>
                           {/if}
                         </div>
                         <p class="text-galaxy-text-dim line-clamp-2">{message.message}</p>
                         <div class="flex items-center gap-2 mt-2">
                           <span class="text-xs text-galaxy-text-dim">
                             Project: {projects.find(p => p.id === message.projectId)?.title || 'Unknown'}
                           </span>
                         </div>
                       </div>
                       <span class="text-galaxy-text-dim text-xs">{formatDateTime(message.timestamp)}</span>
                     </div>
                   </div>
                 {/each}
               </div>
             {/if}
           </div>
                 {:else if activeTab === 'invoices' && userType === 'client'}
           <!-- Invoices Tab -->
           <div class="galaxy-panel p-6">
             <div class="flex justify-between items-center mb-6">
               <h2 class="text-xl font-semibold text-galaxy-text">Invoices</h2>
               <button class="galaxy-button" on:click={handleCreateInvoice}>
                 <span class="mr-2">+</span> New Invoice
               </button>
             </div>
             
             {#if invoices.length === 0}
               <div class="text-center py-12">
                 <div class="text-6xl mb-4">💰</div>
                 <h3 class="text-xl font-semibold text-galaxy-text mb-2">No Invoices Yet</h3>
                 <p class="text-galaxy-text-dim mb-6">Create your first invoice to get started</p>
                 <button class="galaxy-button" on:click={handleCreateInvoice}>
                   Create Your First Invoice
                 </button>
               </div>
             {:else}
               <div class="space-y-4">
                 {#each invoices as invoice}
                   <div class="p-4 bg-galaxy-dark/30 rounded-lg border border-galaxy-primary/20 hover:border-galaxy-primary/40 transition-colors">
                     <div class="flex items-center justify-between">
                       <div class="flex-1">
                         <div class="flex items-center gap-3 mb-2">
                           <h3 class="text-lg font-semibold text-galaxy-text">{invoice.description}</h3>
                           <span class="text-xs px-2 py-1 rounded-full {getStatusColor(invoice.status)} bg-opacity-20">
                             {invoice.status}
                           </span>
                         </div>
                         <div class="flex items-center gap-4 text-sm text-galaxy-text-dim">
                           <span>📅 Due: {formatDate(invoice.dueDate)}</span>
                           <span>💰 Amount: ${invoice.amount}</span>
                           <span>📋 Project: {projects.find(p => p.id === invoice.projectId)?.title || 'Unknown'}</span>
                         </div>
                         {#if invoice.paidDate}
                           <div class="text-sm text-green-400 mt-1">
                             ✅ Paid on {formatDate(invoice.paidDate)}
                           </div>
                         {/if}
                       </div>
                       <div class="flex items-center gap-2">
                         <button 
                           class="galaxy-button text-sm"
                           on:click={() => handleEditInvoice(invoice)}
                         >
                           Edit
                         </button>
                         {#if invoice.status === 'pending'}
                           <button 
                             class="galaxy-button text-sm bg-green-600 hover:bg-green-700"
                             on:click={() => handlePayInvoice(invoice.id)}
                           >
                             Pay
                           </button>
                           <button 
                             class="galaxy-button text-sm bg-red-600 hover:bg-red-700"
                             on:click={() => handleDeleteInvoice(invoice.id)}
                           >
                             Delete
                           </button>
                         {/if}
                       </div>
                     </div>
                   </div>
                 {/each}
               </div>
             {/if}
           </div>
        {:else if activeTab === 'shared-gallery'}
          <!-- Shared Gallery Tab -->
          <div class="galaxy-panel p-6">
            <div class="flex justify-between items-center mb-6">
              <div class="flex items-center gap-4">
                <h2 class="text-xl font-semibold text-galaxy-text">Shared Gallery</h2>
                
                <!-- Project Filter Dropdown -->
                <div class="flex items-center gap-2">
                  <label for="project-filter" class="text-sm text-galaxy-text-dim">Filter by Project:</label>
                  <select 
                    id="project-filter"
                    bind:value={selectedProjectFilter}
                    class="galaxy-input text-sm min-w-[200px]"
                  >
                    <option value={null}>All Projects ({sharedGallery.length} photos)</option>
                    {#each projects as project}
                      <option value={project.id}>
                        {project.title} ({sharedGallery.filter(item => item.projectId === project.id).length} photos)
                      </option>
                    {/each}
                  </select>
                </div>
              </div>
              
              <div class="flex items-center gap-3">
                {#if selectedProjectFilter}
                  <span class="text-sm text-galaxy-text-dim">
                    Showing {filteredSharedGallery.length} photos from {projects.find(p => p.id === selectedProjectFilter)?.title}
                  </span>
                  <button 
                    class="text-sm text-galaxy-primary hover:text-galaxy-accent transition-colors flex items-center gap-1"
                    on:click={() => {
                      selectedProjectFilter = null;
                      handleTabChange('overview');
                    }}
                  >
                    ← Back to Overview
                  </button>
                {/if}
                <button class="galaxy-button" on:click={() => showUploadModal = true}>
                  <span class="mr-2">+</span> Add Photos
                </button>
              </div>
            </div>
            
            {#if sharedGallery.length === 0}
              <div class="text-center py-12">
                <div class="text-6xl mb-4">🖼️</div>
                <h3 class="text-xl font-semibold text-galaxy-text mb-2">No Shared Photos Yet</h3>
                <p class="text-galaxy-text-dim mb-6">Upload photos to share with your {userType === 'client' ? 'photographer' : 'client'}</p>
                <button class="galaxy-button" on:click={() => showUploadModal = true}>
                  Upload Your First Photo
                </button>
              </div>
            {:else if filteredSharedGallery.length === 0 && selectedProjectFilter}
              <div class="text-center py-12">
                <div class="text-6xl mb-4">🔍</div>
                <h3 class="text-xl font-semibold text-galaxy-text mb-2">No Photos for Selected Project</h3>
                <p class="text-galaxy-text-dim mb-6">No photos found for "{projects.find(p => p.id === selectedProjectFilter)?.title}". Try selecting a different project or upload new photos.</p>
                <button class="galaxy-button" on:click={() => selectedProjectFilter = null}>
                  Show All Photos
                </button>
              </div>
            {:else}
              <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {#each filteredSharedGallery as item}
                  <FilePreview 
                    file={item}
                    serverPort={API_BASE.replace('http://localhost:', '').replace('/api', '')}
                    on:previewClick={handlePreviewClick}
                    on:download={handleFileDownload}
                    on:delete={handleFileDelete}
                  />
                {/each}
              </div>
            {/if}
          </div>
        {:else if activeTab === 'portfolio' && userType === 'photographer'}
          <!-- Portfolio Tab (Photographer Only) -->
          <div class="galaxy-panel p-6">
            <div class="flex justify-between items-center mb-6">
              <h2 class="text-xl font-semibold text-galaxy-text">My Portfolio</h2>
              <button class="galaxy-button" on:click={() => showUploadModal = true}>
                <span class="mr-2">+</span> Add Work
              </button>
            </div>
            
            {#if portfolio.length === 0}
              <div class="text-center py-12">
                <div class="text-6xl mb-4">🎨</div>
                <h3 class="text-xl font-semibold text-galaxy-text mb-2">No Portfolio Items Yet</h3>
                <p class="text-galaxy-text-dim mb-6">Add your best work to showcase your photography skills</p>
                <button class="galaxy-button" on:click={() => showUploadModal = true}>
                  Add Your First Work
                </button>
              </div>
            {:else}
              <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {#each portfolio as item}
                  <FilePreview 
                    file={item}
                    serverPort={API_BASE.replace('http://localhost:', '').replace('/api', '')}
                    on:previewClick={handlePreviewClick}
                    on:download={handleFileDownload}
                    on:delete={handleFileDelete}
                  />
                {/each}
              </div>
            {/if}
          </div>
        {/if}
      {/if}
    </main>
  </div>
{/if}

 <!-- Message Modal -->
 <MessageModal 
   isOpen={showMessageModal}
   project={selectedProjectForMessage}
   messages={projectMessages}
   currentUser={user}
   on:close={handleMessageModalClose}
   on:sendMessage={handleSendMessage}
 />

   <!-- Image Modal -->
  <ImageModal 
    isOpen={showImageModal}
    imageUrl={selectedImage ? (selectedImage instanceof File ? URL.createObjectURL(selectedImage) : selectedImage.filePath ? (() => { const serverPort = API_BASE.replace('http://localhost:', '').replace('/api', ''); return `http://localhost:${serverPort}/${selectedImage.filePath}`; })() : selectedImage.imageUrl || '') : ''}
    imageName={selectedImage?.originalName || selectedImage?.name || selectedImage?.fileName || ''}
    metadata={selectedImageMetadata || {}}
    on:close={handleImageModalClose}
    on:imageSaved={handleImageSaved}
  />
 
   <!-- Project Modal -->
  <ProjectModal 
    isOpen={showProjectModal}
    project={selectedProjectForEdit}
    isEditing={isEditingProject}
    on:close={handleProjectModalClose}
    on:submit={handleProjectSubmit}
  />
  
  <!-- Invoice Modal -->
  <InvoiceModal 
    isOpen={showInvoiceModal}
    invoice={selectedInvoiceForEdit}
    isEditing={isEditingInvoice}
    on:close={handleInvoiceModalClose}
    on:submit={handleInvoiceSubmit}
  />
  
  <!-- Upload Modal -->
  <UploadModal 
    isOpen={showUploadModal}
    serverPort={API_BASE.replace('http://localhost:', '').replace('/api', '')}
    uploadType={activeTab === 'portfolio' ? 'portfolio' : activeTab === 'shared-gallery' ? 'shared-gallery' : 'uploads'}
    projects={projects}
    userType={userType}
    on:close={handleUploadModalClose}
    on:filesSelected={handleFilesSelected}
    on:filesRemoved={handleFilesRemoved}
    on:uploadComplete={handleUploadComplete}
  />

<style>
  /* Ensure grid items are properly sized and centered */
  .grid {
    justify-items: center;
  }
  
  /* Make sure FilePreview components have consistent width */
  :global(.file-preview) {
    width: 100%;
    max-width: 280px;
  }
  
  /* Enhanced overview styling */
  .galaxy-panel {
    backdrop-filter: blur(10px);
    border: 1px solid rgba(74, 144, 226, 0.1);
  }
  
  /* Smooth transitions for all interactive elements */
  * {
    transition: all 0.2s ease-in-out;
  }
  
  /* Enhanced button hover effects */
  .galaxy-button:hover {
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(74, 144, 226, 0.3);
  }
  
  /* Card hover effects */
  .galaxy-panel:hover {
    border-color: rgba(74, 144, 226, 0.2);
    box-shadow: 0 8px 25px rgba(0, 0, 0, 0.15);
  }
  
  /* Line clamp utility */
  .line-clamp-2 {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  
  /* Enhanced text selection */
  ::selection {
    background: rgba(74, 144, 226, 0.3);
    color: white;
  }
  
  /* Smooth scrolling */
  html {
    scroll-behavior: smooth;
  }
</style>
