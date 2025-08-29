# Photographers Creative Hub

A comprehensive web application designed to facilitate collaboration between photographers and clients, featuring project management, file sharing, messaging, and portfolio management capabilities.

## 🌟 Features

### Core Functionality
- **Project Management**: Create, edit, and track photography projects
- **File Management**: Upload, organize, and share photos with cloud storage support
- **Real-time Messaging**: Built-in chat system for client-photographer communication
- **Portfolio Management**: Showcase photographer's work with professional galleries
- **Invoice Management**: Generate and track project invoices
- **Notifications**: Email and in-app notifications for project updates

### Technical Features
- **Image Processing**: Automatic image optimization, resizing, and format conversion
- **Cloud Storage**: AWS S3 integration with fallback to local storage
- **Responsive Design**: Modern UI with galaxy-themed design
- **Role-based Access**: Separate interfaces for clients and photographers
- **File Preview**: Advanced image viewing with rotation and cropping tools

## 🚀 Technology Stack

### Frontend
- **Svelte 4**: Modern reactive framework
- **Vite**: Fast build tool and dev server
- **Tailwind CSS**: Utility-first CSS framework
- **JavaScript (ES6+)**: Modern JavaScript features

### Backend
- **Node.js**: Server-side JavaScript runtime
- **Express.js**: Web application framework
- **Sharp**: High-performance image processing
- **Multer**: File upload handling
- **Nodemailer**: Email notifications
- **JWT**: Authentication tokens

### Storage & Services
- **AWS S3**: Cloud storage (configurable)
- **Local Storage**: Fallback file storage
- **Mock Database**: In-memory data storage for development

## 📦 Installation

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn
- Git

### Setup Instructions

1. **Clone the repository**
   ```bash
   git clone https://github.com/Pedurabo/Photographers-Creative-hub.git
   cd Photographers-Creative-hub
   ```

2. **Install server dependencies**
   ```bash
   cd server
   npm install
   ```

3. **Install client dependencies**
   ```bash
   cd ../client
   npm install
   ```

4. **Environment Configuration**
   Create a `.env` file in the server directory:
   ```env
   # Server Configuration
   PORT=3000
   
   # AWS S3 Configuration (optional)
   AWS_ACCESS_KEY_ID=your_access_key
   AWS_SECRET_ACCESS_KEY=your_secret_key
   AWS_REGION=us-east-1
   AWS_S3_BUCKET=your_bucket_name
   
   # Email Configuration (optional)
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=your_email@gmail.com
   SMTP_PASS=your_app_password
   
   # JWT Secret
   JWT_SECRET=your_jwt_secret
   ```

## 🏃‍♂️ Running the Application

### Development Mode

1. **Start the server** (from server directory)
   ```bash
   cd server
   npm run dev
   ```

2. **Start the client** (from client directory)
   ```bash
   cd client
   npm run dev
   ```

3. **Access the application**
   - Frontend: http://localhost:3001
   - Backend API: http://localhost:3000

### Production Mode

1. **Build the client**
   ```bash
   cd client
   npm run build
   ```

2. **Start the server**
   ```bash
   cd server
   npm start
   ```

## 👥 User Roles

### Client Account
- **Demo Credentials**: `client@example.com` / `client123`
- **Features**:
  - View and manage projects
  - Upload photos to shared gallery
  - Send messages to photographers
  - View and pay invoices
  - Access shared photo galleries

### Photographer Account
- **Demo Credentials**: `photographer@example.com` / `photo123`
- **Features**:
  - Create and manage projects
  - Upload portfolio items
  - Send messages to clients
  - Generate invoices
  - Manage shared galleries

## 📁 Project Structure

```
Photographers-Creative-hub/
├── client/                 # Frontend application
│   ├── src/
│   │   ├── lib/
│   │   │   └── components/ # Svelte components
│   │   ├── App.svelte      # Main application component
│   │   └── app.css         # Global styles
│   ├── public/             # Static assets
│   └── package.json
├── server/                 # Backend application
│   ├── services/           # Business logic services
│   ├── config/             # Configuration files
│   ├── uploads/            # File upload directory
│   ├── shared-gallery/     # Shared photos directory
│   ├── thumbnails/         # Generated thumbnails
│   ├── index.js            # Main server file
│   └── package.json
├── .gitignore
└── README.md
```

## 🔧 API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout

### Projects
- `GET /api/projects` - Get all projects
- `POST /api/projects` - Create new project
- `PUT /api/projects/:id` - Update project
- `DELETE /api/projects/:id` - Delete project

### File Management
- `POST /api/shared-gallery` - Upload to shared gallery
- `GET /api/shared-gallery` - Get shared gallery items
- `DELETE /api/shared-gallery/:id` - Delete shared gallery item
- `POST /api/portfolio` - Upload to portfolio
- `GET /api/portfolio` - Get portfolio items

### Messaging
- `GET /api/messages` - Get messages
- `POST /api/messages` - Send message

### Invoices
- `GET /api/invoices` - Get invoices
- `POST /api/invoices` - Create invoice
- `PATCH /api/invoices/:id/pay` - Pay invoice

### Notifications
- `GET /api/notifications` - Get notifications
- `PATCH /api/notifications/:id/read` - Mark as read
- `PATCH /api/notifications/read-all` - Mark all as read

## 🎨 Customization

### Styling
The application uses a custom galaxy theme with CSS variables defined in `client/src/app.css`. You can customize colors, fonts, and other visual elements by modifying these variables.

### Configuration
- **Storage**: Configure cloud storage in `server/config/cloudStorage.js`
- **Email**: Set up SMTP settings in `server/services/notificationService.js`
- **Image Processing**: Adjust settings in `server/services/imageProcessor.js`

## 🐛 Troubleshooting

### Common Issues

1. **Port conflicts**: If ports 3000 or 3001 are in use, the application will automatically find available ports.

2. **File upload issues**: Ensure the upload directories exist and have proper permissions.

3. **Email notifications**: Configure SMTP settings or the application will continue without email functionality.

4. **Image processing**: Ensure Sharp is properly installed for image optimization.

### Development Tips

- Use the browser's developer tools to monitor API calls
- Check the server console for detailed error messages
- The application uses mock authentication for development

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Built with modern web technologies
- Designed for photographers and clients
- Features comprehensive project management capabilities
- Includes advanced file handling and image processing

## 📞 Support

For support and questions, please open an issue on GitHub or contact the development team.

---

**Photographers Creative Hub** - Empowering photographers and clients to collaborate seamlessly in the digital age.
