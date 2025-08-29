const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs-extra');
require('dotenv').config();

// Import file management services
const fileManager = require('./services/fileManager');
const imageProcessor = require('./services/imageProcessor');
const cloudStorage = require('./config/cloudStorage');
const notificationService = require('./services/notificationService');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

// Security middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));
app.use(cors({
  origin: ['http://localhost:3001', 'http://localhost:3002', 'http://localhost:3003', 'http://localhost:3004', 'http://localhost:3005', 'http://localhost:3006', 'http://localhost:3007'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
app.use(limiter);

// Middleware
app.use(compression());
app.use(morgan('combined'));
app.use(express.json({ limit: '2gb' }));
app.use(express.urlencoded({ extended: true, limit: '2gb' }));

// File upload configuration with memory storage for processing
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 2 * 1024 * 1024 * 1024, // 2GB limit
    fieldSize: 2 * 1024 * 1024 * 1024, // 2GB field size limit
  },
  fileFilter: (req, file, cb) => {
    // Allow all file types for now, validation will be done in the file manager
    cb(null, true);
  }
});

// Serve uploaded files with CORS headers
app.use('/uploads', (req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  res.header('Cross-Origin-Resource-Policy', 'cross-origin');
  res.header('Cross-Origin-Embedder-Policy', 'unsafe-none');
  next();
}, express.static(path.join(__dirname, 'uploads')));

// Serve shared gallery files with CORS headers
app.use('/shared-gallery', (req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  res.header('Cross-Origin-Resource-Policy', 'cross-origin');
  res.header('Cross-Origin-Embedder-Policy', 'unsafe-none');
  next();
}, express.static(path.join(__dirname, 'shared-gallery')));

// Mock Database Models
const mockDatabase = {
  users: [
    {
      id: 1,
      email: 'client@example.com',
      password: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // password
      name: 'John Client',
      type: 'client',
      avatar: null,
      createdAt: '2024-01-01T00:00:00.000Z',
      lastLogin: '2024-01-20T10:30:00.000Z'
    },
    {
      id: 2,
      email: 'photographer@example.com',
      password: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // password
      name: 'Sarah Photographer',
      type: 'photographer',
      avatar: null,
      createdAt: '2024-01-01T00:00:00.000Z',
      lastLogin: '2024-01-20T09:15:00.000Z'
    }
  ],
  projects: [
    {
      id: 1,
      title: 'Wedding Photography',
      description: 'Beautiful wedding ceremony and reception photography',
      status: 'in-progress',
      clientId: 1,
      photographerId: 2,
      clientName: 'John Client',
      photographerName: 'Sarah Photographer',
      budget: 2500,
      startDate: '2024-01-15T00:00:00.000Z',
      dueDate: '2024-02-15T00:00:00.000Z',
      createdAt: '2024-01-15T00:00:00.000Z',
      updatedAt: '2024-01-20T00:00:00.000Z',
      tags: ['wedding', 'ceremony', 'reception'],
      priority: 'high'
    },
    {
      id: 2,
      title: 'Portrait Session',
      description: 'Professional headshots for corporate website',
      status: 'completed',
      clientId: 1,
      photographerId: 2,
      clientName: 'John Client',
      photographerName: 'Sarah Photographer',
      budget: 800,
      startDate: '2024-01-10T00:00:00.000Z',
      dueDate: '2024-01-18T00:00:00.000Z',
      createdAt: '2024-01-10T00:00:00.000Z',
      updatedAt: '2024-01-18T00:00:00.000Z',
      tags: ['portrait', 'corporate', 'headshots'],
      priority: 'medium'
    },
    {
      id: 3,
      title: 'Product Photography',
      description: 'E-commerce product images for online store',
      status: 'pending',
      clientId: 1,
      photographerId: 2,
      clientName: 'John Client',
      photographerName: 'Sarah Photographer',
      budget: 1200,
      startDate: '2024-02-01T00:00:00.000Z',
      dueDate: '2024-02-10T00:00:00.000Z',
      createdAt: '2024-01-25T00:00:00.000Z',
      updatedAt: '2024-01-25T00:00:00.000Z',
      tags: ['product', 'e-commerce', 'commercial'],
      priority: 'low'
    }
  ],
  uploads: [],
  messages: [
    {
      id: 1,
      projectId: 1,
      senderId: 1,
      senderName: 'John Client',
      senderType: 'client',
      message: 'Hi Sarah, I love the ceremony photos! Can we get more shots of the first dance?',
      timestamp: '2024-01-20T16:00:00.000Z',
      read: true
    },
    {
      id: 2,
      projectId: 1,
      senderId: 2,
      senderName: 'Sarah Photographer',
      senderType: 'photographer',
      message: 'Absolutely! I have some great first dance shots. I\'ll upload them tomorrow.',
      timestamp: '2024-01-20T16:30:00.000Z',
      read: false
    }
  ],
  invoices: [
    {
      id: 1,
      projectId: 1,
      clientId: 1,
      amount: 2500,
      status: 'paid',
      dueDate: '2024-01-30T00:00:00.000Z',
      paidDate: '2024-01-25T00:00:00.000Z',
      description: 'Wedding Photography Package',
      items: [
        { description: 'Ceremony Photography', amount: 1200 },
        { description: 'Reception Photography', amount: 800 },
        { description: 'Photo Editing', amount: 500 }
      ]
    },
    {
      id: 2,
      projectId: 2,
      clientId: 1,
      amount: 800,
      status: 'paid',
      dueDate: '2024-01-20T00:00:00.000Z',
      paidDate: '2024-01-18T00:00:00.000Z',
      description: 'Portrait Session',
      items: [
        { description: 'Portrait Session', amount: 500 },
        { description: 'Photo Editing', amount: 200 },
        { description: 'Digital Delivery', amount: 100 }
      ]
    }
  ],
  portfolio: [
    {
      id: 1,
      photographerId: 2,
      fileName: 'portfolio_wedding_001.jpg',
      originalName: 'portfolio_wedding_001.jpg',
      filePath: 'uploads/portfolio-wedding-1.jpg',
      fileSize: 4194304, // 4MB
      fileType: 'image/jpeg',
      uploadDate: '2024-01-15T10:00:00.000Z',
      title: 'Wedding Ceremony',
      description: 'Beautiful outdoor wedding ceremony',
      category: 'wedding',
      tags: ['wedding', 'ceremony', 'outdoor', 'romantic'],
      isPublic: true,
      featured: true
    },
    {
      id: 2,
      photographerId: 2,
      fileName: 'portfolio_portrait_001.jpg',
      originalName: 'portfolio_portrait_001.jpg',
      filePath: 'uploads/portfolio-portrait-1.jpg',
      fileSize: 3145728, // 3MB
      fileType: 'image/jpeg',
      uploadDate: '2024-01-12T14:30:00.000Z',
      title: 'Professional Headshot',
      description: 'Corporate headshot for business professional',
      category: 'portrait',
      tags: ['portrait', 'professional', 'corporate', 'headshot'],
      isPublic: true,
      featured: false
    }
  ],
  sharedGallery: [
    // Mock database entries removed - only real uploaded files are stored
  ],
  notifications: [
    {
      id: 1,
      userId: 1,
      type: 'project_update',
      title: 'Project Status Updated',
      message: 'Your project "Wedding Photography" status has been updated to "In Progress"',
      data: {
        projectId: 1,
        projectTitle: 'Wedding Photography',
        status: 'in-progress'
      },
      read: false,
      createdAt: '2024-01-20T10:00:00.000Z',
      expiresAt: '2024-02-19T10:00:00.000Z'
    },
    {
      id: 2,
      userId: 2,
      type: 'new_message',
      title: 'New Message Received',
      message: 'You have received a new message from John Client regarding "Wedding Photography"',
      data: {
        projectId: 1,
        projectTitle: 'Wedding Photography',
        messageId: 1
      },
      read: false,
      createdAt: '2024-01-20T16:00:00.000Z',
      expiresAt: '2024-02-19T16:00:00.000Z'
    }
  ]
};

// Authentication middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ success: false, message: 'Access token required' });
  }

  // Handle mock tokens for demo purposes
  if (token === 'mock-jwt-token-client') {
    req.user = { id: 1, email: 'client@example.com', type: 'client' };
    return next();
  }
  
  if (token === 'mock-jwt-token-photographer') {
    req.user = { id: 2, email: 'photographer@example.com', type: 'photographer' };
    return next();
  }

  // Verify real JWT tokens
  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ success: false, message: 'Invalid token' });
    }
    req.user = user;
    next();
  });
};

// Routes
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'Photographers Creative Hub API is running',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// Authentication routes
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  
  try {
    const user = mockDatabase.users.find(u => u.email === email);
    
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    const isValidPassword = await bcrypt.compare(password, user.password);
    
    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Update last login
    user.lastLogin = new Date().toISOString();

    const token = jwt.sign(
      { id: user.id, email: user.email, type: user.type },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        type: user.type,
        avatar: user.avatar
      },
      token
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Login failed'
    });
  }
});

app.post('/api/auth/logout', authenticateToken, (req, res) => {
  res.json({ success: true, message: 'Logged out successfully' });
});

// User routes
app.get('/api/users/profile', authenticateToken, (req, res) => {
  const user = mockDatabase.users.find(u => u.id === req.user.id);
  
  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  res.json({
    success: true,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      type: user.type,
      avatar: user.avatar,
      createdAt: user.createdAt,
      lastLogin: user.lastLogin
    }
  });
});

// Projects routes
app.get('/api/projects', authenticateToken, (req, res) => {
  const { status, limit = 10, offset = 0 } = req.query;
  
  let projects = mockDatabase.projects;
  
  if (req.user.type === 'client') {
    projects = projects.filter(p => p.clientId === req.user.id);
  } else if (req.user.type === 'photographer') {
    projects = projects.filter(p => p.photographerId === req.user.id);
  }
  
  if (status) {
    projects = projects.filter(p => p.status === status);
  }
  
  const total = projects.length;
  const paginatedProjects = projects.slice(offset, offset + parseInt(limit));
  
  res.json({
    success: true,
    projects: paginatedProjects,
    pagination: {
      total,
      limit: parseInt(limit),
      offset: parseInt(offset),
      hasMore: offset + parseInt(limit) < total
    }
  });
});

app.get('/api/projects/:id', authenticateToken, (req, res) => {
  const project = mockDatabase.projects.find(p => p.id === parseInt(req.params.id));
  
  if (!project) {
    return res.status(404).json({
      success: false,
      message: 'Project not found'
    });
  }
  
  // Check if user has access to this project
  if (req.user.type === 'client' && project.clientId !== req.user.id) {
    return res.status(403).json({
      success: false,
      message: 'Access denied'
    });
  }
  
  if (req.user.type === 'photographer' && project.photographerId !== req.user.id) {
    return res.status(403).json({
      success: false,
      message: 'Access denied'
    });
  }
  
  res.json({
    success: true,
    project
  });
});

// Create new project
app.post('/api/projects', authenticateToken, (req, res) => {
  const { title, description, budget, startDate, dueDate, priority, tags, status } = req.body;
  
  if (!title || !description || !budget || !startDate || !dueDate) {
    return res.status(400).json({
      success: false,
      message: 'Title, description, budget, start date, and due date are required'
    });
  }
  
  const newProject = {
    id: mockDatabase.projects.length + 1,
    title: title.trim(),
    description: description.trim(),
    status: status || 'pending',
    clientId: req.user.type === 'client' ? req.user.id : 1, // Default client for demo
    photographerId: req.user.type === 'photographer' ? req.user.id : 2, // Default photographer for demo
    clientName: req.user.type === 'client' ? 'John Client' : 'John Client',
    photographerName: req.user.type === 'photographer' ? 'Sarah Photographer' : 'Sarah Photographer',
    budget: Number(budget),
    startDate: new Date(startDate).toISOString(),
    dueDate: new Date(dueDate).toISOString(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    tags: tags || [],
    priority: priority || 'medium'
  };
  
  mockDatabase.projects.push(newProject);
  
  res.status(201).json({
    success: true,
    message: 'Project created successfully',
    project: newProject
  });
});

// Update project
app.put('/api/projects/:id', authenticateToken, async (req, res) => {
  const projectId = parseInt(req.params.id);
  const projectIndex = mockDatabase.projects.findIndex(p => p.id === projectId);
  
  if (projectIndex === -1) {
    return res.status(404).json({
      success: false,
      message: 'Project not found'
    });
  }
  
  const project = mockDatabase.projects[projectIndex];
  
  // Check if user has access to this project
  if (req.user.type === 'client' && project.clientId !== req.user.id) {
    return res.status(403).json({
      success: false,
      message: 'Access denied'
    });
  }
  
  if (req.user.type === 'photographer' && project.photographerId !== req.user.id) {
    return res.status(403).json({
      success: false,
      message: 'Access denied'
    });
  }
  
  const { title, description, budget, startDate, dueDate, priority, tags, status } = req.body;
  
  // Store original values for notification
  const originalStatus = project.status;
  const originalTitle = project.title;
  
  // Update project fields
  if (title) project.title = title.trim();
  if (description) project.description = description.trim();
  if (budget) project.budget = Number(budget);
  if (startDate) project.startDate = new Date(startDate).toISOString();
  if (dueDate) project.dueDate = new Date(dueDate).toISOString();
  if (priority) project.priority = priority;
  if (tags) project.tags = tags;
  if (status) project.status = status;
  
  project.updatedAt = new Date().toISOString();
  
  mockDatabase.projects[projectIndex] = project;
  
  // Send notifications if status or title changed
  try {
    const user = mockDatabase.users.find(u => u.id === req.user.id);
    const recipientId = req.user.type === 'client' ? project.photographerId : project.clientId;
    const recipient = mockDatabase.users.find(u => u.id === recipientId);
    
    if (recipient && (status !== originalStatus || title !== originalTitle)) {
      // Send email notification
      await notificationService.sendProjectUpdateNotification(project, {
        status: status || originalStatus,
        message: `Project ${title !== originalTitle ? 'title and ' : ''}status updated to "${status || originalStatus}"`,
        updatedBy: user.name
      }, recipient);
      
      // Create in-app notification
      const notification = notificationService.createInAppNotification(
        recipientId,
        'project_update',
        'Project Updated',
        `Project "${project.title}" has been updated by ${user.name}`,
        {
          projectId: project.id,
          projectTitle: project.title,
          status: project.status
        }
      );
      
      mockDatabase.notifications.push(notification);
    }
  } catch (error) {
    console.error('Failed to send project update notification:', error);
  }
  
  res.json({
    success: true,
    message: 'Project updated successfully',
    project: project
  });
});

// Delete project
app.delete('/api/projects/:id', authenticateToken, (req, res) => {
  const projectId = parseInt(req.params.id);
  const projectIndex = mockDatabase.projects.findIndex(p => p.id === projectId);
  
  if (projectIndex === -1) {
    return res.status(404).json({
      success: false,
      message: 'Project not found'
    });
  }
  
  const project = mockDatabase.projects[projectIndex];
  
  // Check if user has access to this project
  if (req.user.type === 'client' && project.clientId !== req.user.id) {
    return res.status(403).json({
      success: false,
      message: 'Access denied'
    });
  }
  
  if (req.user.type === 'photographer' && project.photographerId !== req.user.id) {
    return res.status(403).json({
      success: false,
      message: 'Access denied'
    });
  }
  
  // Remove project
  mockDatabase.projects.splice(projectIndex, 1);
  
  // Also remove related uploads and messages
  mockDatabase.uploads = mockDatabase.uploads.filter(u => u.projectId !== projectId);
  mockDatabase.messages = mockDatabase.messages.filter(m => m.projectId !== projectId);
  
  res.json({
    success: true,
    message: 'Project deleted successfully'
  });
});



// Portfolio routes (Photographer only)
app.get('/api/portfolio', authenticateToken, (req, res) => {
  if (req.user.type !== 'photographer') {
    return res.status(403).json({
      success: false,
      message: 'Only photographers can access portfolio'
    });
  }
  
  const { limit = 20, offset = 0, category, featured } = req.query;
  
  let portfolio = mockDatabase.portfolio.filter(p => p.photographerId === req.user.id);
  
  if (category) {
    portfolio = portfolio.filter(p => p.category === category);
  }
  
  if (featured === 'true') {
    portfolio = portfolio.filter(p => p.featured);
  }
  
  const total = portfolio.length;
  const paginatedPortfolio = portfolio.slice(offset, offset + parseInt(limit));
  
  res.json({
    success: true,
    portfolio: paginatedPortfolio,
    pagination: {
      total,
      limit: parseInt(limit),
      offset: parseInt(offset),
      hasMore: offset + parseInt(limit) < total
    }
  });
});

app.post('/api/portfolio', authenticateToken, upload.array('files', 10), async (req, res) => {
  if (req.user.type !== 'photographer') {
    return res.status(403).json({
      success: false,
      message: 'Only photographers can upload to portfolio'
    });
  }
  
  try {
    const { 
      title, 
      description, 
      category, 
      tags, 
      isPublic = true, 
      featured = false,
      processImage = 'true',
      generateThumbnail = 'true',
      resize = 'false',
      width,
      height,
      quality = '85',
      format = 'auto',
      addWatermark = 'false',
      watermarkText = 'Photographers Creative Hub',
      originalUrl
    } = req.body;
    
    if (!title || !category) {
      return res.status(400).json({
        success: false,
        message: 'Title and category are required'
      });
    }
    
    const uploadedFiles = [];
    
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        // Use file manager to process and upload file
        const uploadOptions = {
          folder: 'portfolio',
          processImage: processImage === 'true',
          generateThumbnail: generateThumbnail === 'true',
          resize: resize === 'true',
          width: width ? parseInt(width) : undefined,
          height: height ? parseInt(height) : undefined,
          quality: parseInt(quality),
          format,
          addWatermark: addWatermark === 'true',
          watermarkText,
          metadata: {
            uploadedBy: req.user.type,
            uploadedById: req.user.id,
            title: title || `Portfolio Item: ${file.originalname}`,
            description: description || `Portfolio item: ${file.originalname}`,
            category: category,
            tags: tags ? tags.split(',').map(tag => tag.trim()) : [],
            isModified: !!originalUrl,
            originalUrl: originalUrl || null
          }
        };

        const result = await fileManager.uploadFile(file, uploadOptions);
        
        if (result.success) {
          const portfolioId = mockDatabase.portfolio.length + 1;
          
          const portfolioData = {
            id: portfolioId,
            photographerId: req.user.id,
            fileName: result.file.fileName,
            originalName: result.file.originalName,
            filePath: result.file.filePath,
            thumbnailPath: result.file.thumbnailPath,
            fileSize: result.file.fileSize,
            fileType: result.file.fileType,
            url: result.file.url,
            storageType: result.file.storageType,
            uploadDate: result.file.uploadDate,
            title: title || `Portfolio Item: ${file.originalname}`,
            description: description || `Portfolio item: ${file.originalname}`,
            category: category,
            tags: tags ? tags.split(',').map(tag => tag.trim()) : [],
            isPublic: isPublic === 'true',
            featured: featured === 'true',
            metadata: result.file.metadata
          };
          
          mockDatabase.portfolio.push(portfolioData);
          uploadedFiles.push(portfolioData);
        } else {
          console.error(`Failed to upload ${file.originalname} to portfolio:`, result.error);
        }
      }
    }
    
    res.json({
      success: true,
      message: `${uploadedFiles.length} file(s) added to portfolio successfully`,
      portfolio: uploadedFiles
    });
    
  } catch (error) {
    console.error('Portfolio upload error:', error);
    res.status(500).json({
      success: false,
      message: 'Portfolio upload failed',
      error: error.message
    });
  }
});

// Shared Gallery routes
app.get('/api/shared-gallery', authenticateToken, (req, res) => {
  const { projectId, limit = 20, offset = 0 } = req.query;
  
  let sharedGallery = mockDatabase.sharedGallery;
  
  if (projectId) {
    sharedGallery = sharedGallery.filter(sg => sg.projectId === parseInt(projectId));
  }
  
  // Shared gallery should be synchronized between client and photographer
  // Show all shared gallery items regardless of user type
  // This allows both client and photographer to see the same shared gallery
  
  const total = sharedGallery.length;
  const paginatedGallery = sharedGallery.slice(offset, offset + parseInt(limit));
  
  res.json({
    success: true,
    sharedGallery: paginatedGallery,
    pagination: {
      total,
      limit: parseInt(limit),
      offset: parseInt(offset),
      hasMore: offset + parseInt(limit) < total
    }
  });
});

app.post('/api/shared-gallery', authenticateToken, upload.array('files', 10), async (req, res) => {
  try {
    const { 
      projectId, 
      title, 
      description, 
      tags,
      processImage = 'true',
      generateThumbnail = 'true',
      resize = 'false',
      width,
      height,
      quality = '85',
      format = 'auto',
      addWatermark = 'false',
      watermarkText = 'Photographers Creative Hub',
      destination,
      originalUrl
    } = req.body;
    
    // Handle modified image uploads (no projectId required)
    let project = null;
    let finalProjectId = projectId;
    
    if (finalProjectId) {
      project = mockDatabase.projects.find(p => p.id === parseInt(finalProjectId));
      if (!project) {
        return res.status(404).json({
          success: false,
          message: 'Project not found'
        });
      }
      
      if (req.user.type === 'client' && project.clientId !== req.user.id) {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }
      
      if (req.user.type === 'photographer' && project.photographerId !== req.user.id) {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }
    } else {
      // For modified images, use the first available project for the user
      project = mockDatabase.projects.find(p => 
        (req.user.type === 'client' && p.clientId === req.user.id) ||
        (req.user.type === 'photographer' && p.photographerId === req.user.id)
      );
      
      if (project) {
        finalProjectId = project.id;
      }
    }
    
    const uploadedFiles = [];
    
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        // Use file manager to process and upload file
        const uploadOptions = {
          folder: 'shared-gallery',
          processImage: processImage === 'true',
          generateThumbnail: generateThumbnail === 'true',
          resize: resize === 'true',
          width: width ? parseInt(width) : undefined,
          height: height ? parseInt(height) : undefined,
          quality: parseInt(quality),
          format,
          addWatermark: addWatermark === 'true',
          watermarkText,
          metadata: {
            projectId: finalProjectId ? parseInt(finalProjectId) : null,
            uploadedBy: req.user.type,
            uploadedById: req.user.id,
            title: title || `Shared Photo: ${file.originalname}`,
            description: description || (project ? `Shared photo for project: ${project.title}` : `Modified image: ${file.originalname}`),
            tags: tags ? tags.split(',').map(tag => tag.trim()) : [],
            isModified: !!originalUrl,
            originalUrl: originalUrl || null
          }
        };

        const result = await fileManager.uploadFile(file, uploadOptions);
        
        if (result.success) {
          const galleryId = mockDatabase.sharedGallery.length + 1;
          
          const galleryData = {
            id: galleryId,
            projectId: finalProjectId ? parseInt(finalProjectId) : null,
            clientId: project ? project.clientId : req.user.id,
            photographerId: project ? project.photographerId : req.user.id,
            fileName: result.file.fileName,
            originalName: result.file.originalName,
            filePath: result.file.filePath,
            thumbnailPath: result.file.thumbnailPath,
            fileSize: result.file.fileSize,
            fileType: result.file.fileType,
            url: result.file.url,
            storageType: result.file.storageType,
            uploadDate: result.file.uploadDate,
            uploadedBy: req.user.type,
            uploadedById: req.user.id,
            title: title || `Shared Photo: ${file.originalname}`,
            description: description || (project ? `Shared photo for project: ${project.title}` : `Modified image: ${file.originalname}`),
            tags: tags ? tags.split(',').map(tag => tag.trim()) : [],
            status: 'pending',
            metadata: result.file.metadata
          };
          
          mockDatabase.sharedGallery.push(galleryData);
          uploadedFiles.push(galleryData);
        } else {
          console.error(`Failed to upload ${file.originalname} to shared gallery:`, result.error);
        }
      }
    }
    
    res.json({
      success: true,
      message: `${uploadedFiles.length} file(s) added to shared gallery successfully`,
      sharedGallery: uploadedFiles
    });
    
  } catch (error) {
    console.error('Shared gallery upload error:', error);
    res.status(500).json({
      success: false,
      message: 'Shared gallery upload failed',
      error: error.message
    });
  }
});

// Delete shared gallery item
app.delete('/api/shared-gallery/:id', authenticateToken, async (req, res) => {
  try {
    const galleryItem = mockDatabase.sharedGallery.find(item => item.id === parseInt(req.params.id));
    
    if (!galleryItem) {
      return res.status(404).json({
        success: false,
        message: 'Shared gallery item not found'
      });
    }
    
    // Check if user has access to this item
    const project = mockDatabase.projects.find(p => p.id === galleryItem.projectId);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }
    
    if (req.user.type === 'client' && project.clientId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }
    
    if (req.user.type === 'photographer' && project.photographerId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }
    
    // Delete file from storage using file manager
    if (galleryItem.filePath) {
      try {
        await fileManager.deleteFile(galleryItem.filePath);
      } catch (error) {
        console.error('Error deleting file from storage:', error);
        // Continue with database deletion even if file deletion fails
      }
    }
    
    // Remove from database
    const itemIndex = mockDatabase.sharedGallery.findIndex(item => item.id === parseInt(req.params.id));
    if (itemIndex > -1) {
      mockDatabase.sharedGallery.splice(itemIndex, 1);
    }
    
    res.json({
      success: true,
      message: 'Shared gallery item deleted successfully'
    });
    
  } catch (error) {
    console.error('Delete shared gallery item error:', error);
    res.status(500).json({
      success: false,
      message: 'Delete failed',
      error: error.message
    });
  }
});

// Messages routes
app.get('/api/messages', authenticateToken, (req, res) => {
  const { projectId, limit = 50, offset = 0 } = req.query;
  
  let messages = mockDatabase.messages;
  
  if (projectId) {
    messages = messages.filter(m => m.projectId === parseInt(projectId));
  }
  
  // Filter by user's projects
  const userProjects = mockDatabase.projects.filter(p => {
    if (req.user.type === 'client') {
      return p.clientId === req.user.id;
    } else {
      return p.photographerId === req.user.id;
    }
  });
  
  const userProjectIds = userProjects.map(p => p.id);
  messages = messages.filter(m => userProjectIds.includes(m.projectId));
  
  const total = messages.length;
  const paginatedMessages = messages.slice(offset, offset + parseInt(limit));
  
  res.json({
    success: true,
    messages: paginatedMessages,
    pagination: {
      total,
      limit: parseInt(limit),
      offset: parseInt(offset),
      hasMore: offset + parseInt(limit) < total
    }
  });
});

app.post('/api/messages', authenticateToken, async (req, res) => {
  const { projectId, message } = req.body;
  
  if (!projectId || !message) {
    return res.status(400).json({
      success: false,
      message: 'Project ID and message are required'
    });
  }
  
  // Check if user has access to this project
  const project = mockDatabase.projects.find(p => p.id === parseInt(projectId));
  if (!project) {
    return res.status(404).json({
      success: false,
      message: 'Project not found'
    });
  }
  
  if (req.user.type === 'client' && project.clientId !== req.user.id) {
    return res.status(403).json({
      success: false,
      message: 'Access denied'
    });
  }
  
  if (req.user.type === 'photographer' && project.photographerId !== req.user.id) {
    return res.status(403).json({
      success: false,
      message: 'Access denied'
    });
  }
  
  const user = mockDatabase.users.find(u => u.id === req.user.id);
  
  const newMessage = {
    id: mockDatabase.messages.length + 1,
    projectId: parseInt(projectId),
    senderId: req.user.id,
    senderName: user.name,
    senderType: req.user.type,
    message,
    timestamp: new Date().toISOString(),
    read: false
  };
  
  mockDatabase.messages.push(newMessage);
  
  // Send notifications to the other party
  try {
    const recipientId = req.user.type === 'client' ? project.photographerId : project.clientId;
    const recipient = mockDatabase.users.find(u => u.id === recipientId);
    
    if (recipient) {
      // Send email notification
      await notificationService.sendNewMessageNotification(project, newMessage, user, recipient);
      
      // Create in-app notification
      const notification = notificationService.createInAppNotification(
        recipientId,
        'new_message',
        'New Message Received',
        `You have received a new message from ${user.name} regarding "${project.title}"`,
        {
          projectId: project.id,
          projectTitle: project.title,
          messageId: newMessage.id
        }
      );
      
      mockDatabase.notifications.push(notification);
    }
  } catch (error) {
    console.error('Failed to send notification:', error);
  }
  
  res.json({
    success: true,
    message: newMessage
  });
});

// Invoices routes
app.get('/api/invoices', authenticateToken, (req, res) => {
  const { status, limit = 10, offset = 0 } = req.query;
  
  let invoices = mockDatabase.invoices;
  
  if (req.user.type === 'client') {
    invoices = invoices.filter(i => i.clientId === req.user.id);
  }
  
  if (status) {
    invoices = invoices.filter(i => i.status === status);
  }
  
  const total = invoices.length;
  const paginatedInvoices = invoices.slice(offset, offset + parseInt(limit));
  
  res.json({
    success: true,
    invoices: paginatedInvoices,
    pagination: {
      total,
      limit: parseInt(limit),
      offset: parseInt(offset),
      hasMore: offset + parseInt(limit) < total
    }
  });
});

// Get single invoice
app.get('/api/invoices/:id', authenticateToken, (req, res) => {
  const invoiceId = parseInt(req.params.id);
  const invoice = mockDatabase.invoices.find(i => i.id === invoiceId);
  
  if (!invoice) {
    return res.status(404).json({
      success: false,
      message: 'Invoice not found'
    });
  }
  
  // Check if user has access to this invoice
  if (req.user.type === 'client' && invoice.clientId !== req.user.id) {
    return res.status(403).json({
      success: false,
      message: 'Access denied'
    });
  }
  
  res.json({
    success: true,
    invoice
  });
});

// Create new invoice
app.post('/api/invoices', authenticateToken, (req, res) => {
  const { projectId, description, amount, dueDate, status, items } = req.body;
  
  // Validate required fields
  if (!projectId || !description || !amount || !dueDate) {
    return res.status(400).json({
      success: false,
      message: 'Project ID, description, amount, and due date are required'
    });
  }
  
  // Check if project exists and user has access
  const project = mockDatabase.projects.find(p => p.id === parseInt(projectId));
  if (!project) {
    return res.status(404).json({
      success: false,
      message: 'Project not found'
    });
  }
  
  if (req.user.type === 'client' && project.clientId !== req.user.id) {
    return res.status(403).json({
      success: false,
      message: 'Access denied to this project'
    });
  }
  
  // Create new invoice
  const newInvoice = {
    id: mockDatabase.invoices.length > 0 ? Math.max(...mockDatabase.invoices.map(i => i.id)) + 1 : 1,
    projectId: parseInt(projectId),
    clientId: project.clientId,
    description,
    amount: parseFloat(amount),
    dueDate: new Date(dueDate).toISOString(),
    status: status || 'pending',
    items: items || [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  
  mockDatabase.invoices.push(newInvoice);
  
  res.status(201).json({
    success: true,
    message: 'Invoice created successfully',
    invoice: newInvoice
  });
});

// Update invoice
app.put('/api/invoices/:id', authenticateToken, (req, res) => {
  const invoiceId = parseInt(req.params.id);
  const invoiceIndex = mockDatabase.invoices.findIndex(i => i.id === invoiceId);
  
  if (invoiceIndex === -1) {
    return res.status(404).json({
      success: false,
      message: 'Invoice not found'
    });
  }
  
  const invoice = mockDatabase.invoices[invoiceIndex];
  
  // Check if user has access to this invoice
  if (req.user.type === 'client' && invoice.clientId !== req.user.id) {
    return res.status(403).json({
      success: false,
      message: 'Access denied'
    });
  }
  
  const { description, amount, dueDate, status, items } = req.body;
  
  // Update invoice fields
  if (description !== undefined) invoice.description = description;
  if (amount !== undefined) invoice.amount = parseFloat(amount);
  if (dueDate !== undefined) invoice.dueDate = new Date(dueDate).toISOString();
  if (status !== undefined) invoice.status = status;
  if (items !== undefined) invoice.items = items;
  
  invoice.updatedAt = new Date().toISOString();
  
  // Update paid date if status changed to paid
  if (status === 'paid' && invoice.status === 'paid' && !invoice.paidDate) {
    invoice.paidDate = new Date().toISOString();
  }
  
  mockDatabase.invoices[invoiceIndex] = invoice;
  
  res.json({
    success: true,
    message: 'Invoice updated successfully',
    invoice
  });
});

// Delete invoice
app.delete('/api/invoices/:id', authenticateToken, (req, res) => {
  const invoiceId = parseInt(req.params.id);
  const invoiceIndex = mockDatabase.invoices.findIndex(i => i.id === invoiceId);
  
  if (invoiceIndex === -1) {
    return res.status(404).json({
      success: false,
      message: 'Invoice not found'
    });
  }
  
  const invoice = mockDatabase.invoices[invoiceIndex];
  
  // Check if user has access to this invoice
  if (req.user.type === 'client' && invoice.clientId !== req.user.id) {
    return res.status(403).json({
      success: false,
      message: 'Access denied'
    });
  }
  
  // Only allow deletion of pending invoices
  if (invoice.status !== 'pending') {
    return res.status(400).json({
      success: false,
      message: 'Only pending invoices can be deleted'
    });
  }
  
  mockDatabase.invoices.splice(invoiceIndex, 1);
  
  res.json({
    success: true,
    message: 'Invoice deleted successfully'
  });
});

// Mark invoice as paid
app.patch('/api/invoices/:id/pay', authenticateToken, (req, res) => {
  const invoiceId = parseInt(req.params.id);
  const invoiceIndex = mockDatabase.invoices.findIndex(i => i.id === invoiceId);
  
  if (invoiceIndex === -1) {
    return res.status(404).json({
      success: false,
      message: 'Invoice not found'
    });
  }
  
  const invoice = mockDatabase.invoices[invoiceIndex];
  
  // Check if user has access to this invoice
  if (req.user.type === 'client' && invoice.clientId !== req.user.id) {
    return res.status(403).json({
      success: false,
      message: 'Access denied'
    });
  }
  
  if (invoice.status === 'paid') {
    return res.status(400).json({
      success: false,
      message: 'Invoice is already paid'
    });
  }
  
  invoice.status = 'paid';
  invoice.paidDate = new Date().toISOString();
  invoice.updatedAt = new Date().toISOString();
  
  mockDatabase.invoices[invoiceIndex] = invoice;
  
  res.json({
    success: true,
    message: 'Invoice marked as paid',
    invoice
  });
});

// Notifications routes
app.get('/api/notifications', authenticateToken, (req, res) => {
  const { limit = 50, offset = 0, unreadOnly = false } = req.query;
  
  let notifications = mockDatabase.notifications.filter(n => n.userId === req.user.id);
  
  if (unreadOnly === 'true') {
    notifications = notifications.filter(n => !n.read);
  }
  
  // Sort by creation date (newest first)
  notifications.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  
  const total = notifications.length;
  const paginatedNotifications = notifications.slice(offset, offset + parseInt(limit));
  
  res.json({
    success: true,
    notifications: paginatedNotifications,
    pagination: {
      total,
      limit: parseInt(limit),
      offset: parseInt(offset),
      hasMore: offset + parseInt(limit) < total
    }
  });
});

app.patch('/api/notifications/:id/read', authenticateToken, (req, res) => {
  const notificationId = parseInt(req.params.id);
  const notification = mockDatabase.notifications.find(n => n.id === notificationId && n.userId === req.user.id);
  
  if (!notification) {
    return res.status(404).json({
      success: false,
      message: 'Notification not found'
    });
  }
  
  notification.read = true;
  
  res.json({
    success: true,
    message: 'Notification marked as read',
    notification
  });
});

app.patch('/api/notifications/read-all', authenticateToken, (req, res) => {
  const userNotifications = mockDatabase.notifications.filter(n => n.userId === req.user.id && !n.read);
  
  userNotifications.forEach(notification => {
    notification.read = true;
  });
  
  res.json({
    success: true,
    message: `${userNotifications.length} notifications marked as read`
  });
});

app.delete('/api/notifications/:id', authenticateToken, (req, res) => {
  const notificationId = parseInt(req.params.id);
  const notificationIndex = mockDatabase.notifications.findIndex(n => n.id === notificationId && n.userId === req.user.id);
  
  if (notificationIndex === -1) {
    return res.status(404).json({
      success: false,
      message: 'Notification not found'
    });
  }
  
  mockDatabase.notifications.splice(notificationIndex, 1);
  
  res.json({
    success: true,
    message: 'Notification deleted successfully'
  });
});

// Dashboard statistics
app.get('/api/dashboard/stats', authenticateToken, (req, res) => {
  const userProjects = mockDatabase.projects.filter(p => {
    if (req.user.type === 'client') {
      return p.clientId === req.user.id;
    } else {
      return p.photographerId === req.user.id;
    }
  });
  
  const userInvoices = req.user.type === 'client' ? 
    mockDatabase.invoices.filter(i => i.clientId === req.user.id) : [];
  
  const stats = {
    totalProjects: userProjects.length,
    activeProjects: userProjects.filter(p => p.status === 'in-progress').length,
    completedProjects: userProjects.filter(p => p.status === 'completed').length,
    pendingProjects: userProjects.filter(p => p.status === 'pending').length,
    totalSpent: userInvoices.reduce((sum, invoice) => sum + invoice.amount, 0),
    pendingInvoices: userInvoices.filter(i => i.status === 'pending').length
  };
  
  res.json({
    success: true,
    stats
  });
});

// File Management System API Endpoints
app.get('/api/file-management/storage-info', authenticateToken, (req, res) => {
  try {
    const storageInfo = cloudStorage.getStorageInfo();
    res.json({
      success: true,
      storageInfo
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get storage info',
      error: error.message
    });
  }
});

app.get('/api/file-management/stats', authenticateToken, async (req, res) => {
  try {
    const stats = await fileManager.getStorageStats();
    res.json({
      success: true,
      stats
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get storage stats',
      error: error.message
    });
  }
});

app.post('/api/file-management/process-image', authenticateToken, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file provided'
      });
    }

    const { 
      resize = 'false',
      width,
      height,
      quality = '85',
      format = 'auto',
      addWatermark = 'false',
      watermarkText = 'Photographers Creative Hub'
    } = req.body;

    const options = {
      resize: resize === 'true',
      width: width ? parseInt(width) : undefined,
      height: height ? parseInt(height) : undefined,
      quality: parseInt(quality),
      format,
      addWatermark: addWatermark === 'true',
      watermarkText
    };

    const result = await imageProcessor.processImage(req.file, options);
    
    res.json({
      success: true,
      result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Image processing failed',
      error: error.message
    });
  }
});

app.post('/api/file-management/validate-image', authenticateToken, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file provided'
      });
    }

    const validation = await imageProcessor.validateImage(req.file);
    
    res.json({
      success: true,
      validation
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Image validation failed',
      error: error.message
    });
  }
});

app.get('/api/file-management/supported-formats', authenticateToken, (req, res) => {
  try {
    const formats = imageProcessor.getSupportedFormats();
    const maxFileSize = imageProcessor.getMaxFileSize();
    const maxDimensions = imageProcessor.getMaxDimensions();
    
    res.json({
      success: true,
      formats,
      maxFileSize,
      maxDimensions
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get supported formats',
      error: error.message
    });
  }
});

app.delete('/api/file-management/delete/:filePath(*)', authenticateToken, async (req, res) => {
  try {
    const { filePath } = req.params;
    const result = await fileManager.deleteFile(filePath);
    
    if (result.success) {
      res.json({
        success: true,
        message: result.message
      });
    } else {
      res.status(400).json({
        success: false,
        message: result.error
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'File deletion failed',
      error: error.message
    });
  }
});

app.get('/api/file-management/file-info/:filePath(*)', authenticateToken, async (req, res) => {
  try {
    const { filePath } = req.params;
    const result = await fileManager.getFileInfo(filePath);
    
    if (result.success) {
      res.json({
        success: true,
        fileInfo: result
      });
    } else {
      res.status(400).json({
        success: false,
        message: result.error
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get file info',
      error: error.message
    });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

// Function to generate sample images for portfolio and shared gallery
async function generateSampleImages() {
  const { createCanvas } = require('canvas');
  const uploadDir = path.join(__dirname, 'uploads');
  fs.ensureDirSync(uploadDir);
  
  // Generate portfolio sample images
  const portfolioImages = [
    { filename: 'portfolio-wedding-1.jpg', title: 'Wedding Ceremony', width: 1920, height: 1080, color: '#FF6B6B' },
    { filename: 'portfolio-portrait-1.jpg', title: 'Professional Headshot', width: 1200, height: 1600, color: '#4ECDC4' }
  ];
  
  // Generate shared gallery sample images (only if no real files exist)
  const sharedImages = [
    // Removed sample images to avoid conflicts with real uploaded files
  ];
  
  const allImages = [...portfolioImages, ...sharedImages];
  
  for (const image of allImages) {
    const filePath = path.join(uploadDir, image.filename);
    
    // Only create if file doesn't exist
    if (!fs.existsSync(filePath)) {
      const canvas = createCanvas(image.width, image.height);
      const ctx = canvas.getContext('2d');
      
      // Create gradient background
      const gradient = ctx.createLinearGradient(0, 0, image.width, image.height);
      gradient.addColorStop(0, image.color);
      gradient.addColorStop(1, '#2C3E50');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, image.width, image.height);
      
      // Add text
      ctx.fillStyle = 'white';
      ctx.font = '48px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(image.title, image.width / 2, image.height / 2);
      
      // Add subtitle
      ctx.font = '24px Arial';
      ctx.fillText('Sample Image', image.width / 2, image.height / 2 + 60);
      
      // Save as JPEG
      const buffer = canvas.toBuffer('image/jpeg');
      fs.writeFileSync(filePath, buffer);
      console.log(`Generated sample image: ${image.filename}`);
    }
  }
}

// Function to find an available port
function findAvailablePort(startPort) {
  return new Promise((resolve, reject) => {
    const net = require('net');
    const server = net.createServer();
    
    server.listen(startPort, () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
    
    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        resolve(findAvailablePort(startPort + 1));
      } else {
        reject(err);
      }
    });
  });
}

// Start server with port fallback
async function startServer() {
  try {
    const availablePort = await findAvailablePort(PORT);
    
    app.listen(availablePort, async () => {
      console.log(`🚀 Photographers Creative Hub Server running on port ${availablePort}`);
      console.log(`📡 Health check: http://localhost:${availablePort}/api/health`);
      console.log(`🔐 API Documentation: http://localhost:${availablePort}/api`);
      
      // Generate sample images for portfolio and shared gallery
      await generateSampleImages();
      
      // Update CORS origins to include the new port
      const corsOrigins = [
        'http://localhost:3001', 'http://localhost:3002', 'http://localhost:3003', 
        'http://localhost:3004', 'http://localhost:3005', 'http://localhost:3006', 
        'http://localhost:3007', 'http://localhost:3008', 'http://localhost:3009', 
        'http://localhost:3010'
      ];
      
      // Write port to a file for the frontend to read
      const fs = require('fs');
      fs.writeFileSync(path.join(__dirname, 'server-port.txt'), availablePort.toString());
      
      // Start the port copy script
      require('./copy-port.js');
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
