# 🎨 Brush Brain - Professional Image Converter

A modern, secure, and feature-rich image conversion tool built with React. Transform your images between multiple formats with professional quality and an intuitive user experience.

## ✨ Features

### 🔐 **Authentication System**
- **User Registration & Login**: Secure signup and signin functionality
- **Personal Accounts**: Save your preferences and conversion history
- **Protected Routes**: Access converter only when authenticated

### 🎯 **Image Conversion**
- **Multiple Formats**: Support for JPEG, PNG, WebP, GIF (with more formats coming soon)
- **Drag & Drop**: Intuitive file upload with drag-and-drop support
- **Quality Control**: Adjustable quality settings for optimal file sizes
- **Real-time Preview**: See original and converted images side-by-side
- **Progress Tracking**: Visual progress indicators during conversion

### 🎨 **User Experience**
- **Modern Design**: Beautiful gradient backgrounds and glassmorphism effects
- **Responsive Layout**: Works perfectly on desktop, tablet, and mobile
- **Smooth Animations**: Engaging transitions and hover effects
- **Privacy First**: All processing happens locally - your images never leave your device

### 🚀 **Performance**
- **Lightning Fast**: Optimized conversion engine
- **Local Processing**: No server uploads required
- **Efficient Algorithms**: Maintain image quality while optimizing file sizes

## 🛠️ Technology Stack

### Frontend
- **React 19** - Modern React with hooks and functional components
- **React Router** - Client-side routing for navigation
- **CSS3** - Modern styling with gradients, animations, and responsive design

### Backend (Vercel Serverless)
- **Node.js** - Serverless functions on Vercel
- **MongoDB Atlas** - Cloud database for user data and conversion history
- **JWT Authentication** - Secure token-based auth
- **Sharp** - High-performance image processing
- **Vercel Blob Storage** - Secure file storage for images
- **Mongoose** - MongoDB object modeling

## 📦 Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd brush-brain
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npm start
   ```

4. **Open your browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

## 🔧 Available Scripts

### `npm start`
Runs the app in development mode with hot reloading.

### `npm run build`
Builds the app for production to the `build` folder.

### `npm test`
Launches the test runner in interactive watch mode.

### `npm run eject`
**Note: This is a one-way operation!**
Ejects from Create React App for advanced customization.

## 🎯 Supported Image Formats

### ✅ **Currently Supported**
- **JPEG/JPG** - Best for photographs and complex images
- **PNG** - Best for graphics with transparency
- **WebP** - Modern format with excellent compression
- **GIF** - Animated images and simple graphics

### 🚧 **Coming Soon**
- **BMP** - Windows Bitmap format
- **TIFF** - High-quality archival format
- **SVG** - Scalable Vector Graphics
- **ICO** - Icon format for favicons

## 🔒 Security & Privacy

- **Server-side Processing**: Images are processed securely on Vercel's servers
- **JWT Authentication**: Secure token-based authentication
- **MongoDB Storage**: User data and conversion history stored securely
- **Vercel Blob Storage**: Converted images stored in Vercel's secure blob storage
- **Rate Limiting**: API endpoints protected against abuse
- **HTTPS**: All connections secured with SSL/TLS

## 📱 Responsive Design

Brush Brain is fully responsive and works seamlessly across:
- **Desktop computers** (1920px+)
- **Laptops** (1024px - 1920px)
- **Tablets** (768px - 1024px)
- **Mobile phones** (320px - 768px)

## 🎨 Design Philosophy

- **Modern Aesthetics**: Clean, professional design with beautiful gradients
- **Intuitive UX**: Easy-to-use interface with clear visual feedback
- **Performance Focused**: Fast loading and smooth interactions
- **Accessibility**: Proper contrast ratios and keyboard navigation

## 🚀 Deployment to Vercel

### Prerequisites
- [Vercel Account](https://vercel.com)
- [MongoDB Atlas Account](https://www.mongodb.com/atlas) (for database)
- [Git Repository](https://github.com) (recommended)

### Step 1: Set up MongoDB Atlas
1. Create a free account at [MongoDB Atlas](https://www.mongodb.com/atlas)
2. Create a new cluster (free tier is fine)
3. Create a database user with read/write permissions
4. Get your connection string from "Connect" > "Connect your application"
5. Replace `<username>`, `<password>`, and `<database>` in the connection string

### Step 2: Deploy to Vercel
**Option A: Using the automated script (Recommended)**
```bash
# Run the deployment script (Windows)
deploy.bat

# Or for Linux/Mac:
./deploy.sh
```

**Option B: Manual deployment**
```bash
# Install Vercel CLI
npm install -g vercel

# Login to Vercel
vercel login

# Deploy
vercel --prod
```

### Step 3: Configure Environment Variables
In your Vercel dashboard, go to your project Settings → Environment Variables and add:

```
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/brush-brain?retryWrites=true&w=majority
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRE=7d
FREE_CONVERSIONS_LIMIT=10
PREMIUM_CONVERSIONS_LIMIT=1000
```

### Step 4: Test Your Deployment
- **Frontend**: `https://your-app-name.vercel.app`
- **API Health Check**: `https://your-app-name.vercel.app/api/health`
- **Register a test account**
- **Upload and convert an image**

## � Troubleshooting

### Build Issues
```bash
# Clear node_modules and reinstall
rm -rf node_modules package-lock.json
npm install

# Clear npm cache
npm cache clean --force
```

### API Issues
- Check Vercel function logs in your dashboard
- Verify environment variables are set correctly
- Test API endpoints individually

### Database Issues
- Ensure MongoDB Atlas IP whitelist includes `0.0.0.0/0` (all IPs)
- Verify connection string format
- Check database user permissions

### Deployment Issues
```bash
# Redeploy manually
vercel --prod

# Check deployment status
vercel ls
```

## 📊 Performance & Scaling

- **Serverless Functions**: Automatic scaling based on traffic
- **CDN**: Global content delivery via Vercel
- **Blob Storage**: Optimized file storage and delivery
- **Database**: MongoDB Atlas with automatic scaling

## 🤝 Contributing

We welcome contributions! Please feel free to submit issues and pull requests.

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

---

**Made with ❤️ using React**

### Analyzing the Bundle Size

This section has moved here: [https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size](https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size)

### Making a Progressive Web App

This section has moved here: [https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app](https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app)

### Advanced Configuration

This section has moved here: [https://facebook.github.io/create-react-app/docs/advanced-configuration](https://facebook.github.io/create-react-app/docs/advanced-configuration)

### Deployment

This section has moved here: [https://facebook.github.io/create-react-app/docs/deployment](https://facebook.github.io/create-react-app/docs/deployment)

### `npm run build` fails to minify

This section has moved here: [https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify](https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify)
