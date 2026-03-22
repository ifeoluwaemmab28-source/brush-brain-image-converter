import React, { useState, useRef, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { AuthProvider, useAuth } from './AuthContext';
import Login from './Login';
import Signup from './Signup';
import './App.css';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Main Converter Component
const ImageConverter = () => {
  const [originalImage, setOriginalImage] = useState(null);
  const [convertedImage, setConvertedImage] = useState(null);
  const [selectedFormat, setSelectedFormat] = useState('JPEG');
  const [quality, setQuality] = useState(80);
  const [isConverting, setIsConverting] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [conversionProgress, setConversionProgress] = useState(0);
  const [error, setError] = useState('');
  const [requireAccount, setRequireAccount] = useState(false);
  const [imageUrl, setImageUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const fileInputRef = useRef(null);
  const { user, logout, getAuthHeaders } = useAuth();

  useEffect(() => {
    if (user) {
      setRequireAccount(false);
    }
  }, [user]);


  // Handle drag events
  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      // Only set dragActive to false if we're leaving the upload area entirely
      if (!e.currentTarget.contains(e.relatedTarget)) {
        setDragActive(false);
      }
    }
  };

  // Handle drop
  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  // Handle file selection
  const handleFile = (file) => {
    if (file && file.type.startsWith('image/')) {
      setSelectedFile(file);
      setOriginalImage(URL.createObjectURL(file));
      setConvertedImage(null);
      setConversionProgress(0);
      setError('');
    } else {
      setError('Please select a valid image file!');
    }
  };

  // Handle image upload
  const handleImageUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      handleFile(file);
    }
  };

  // Load image from URL
  const handleLoadUrl = async () => {
    setError('');

    if (!imageUrl) {
      setError('Please enter a valid image URL.');
      return;
    }

    try {
      const response = await fetch(imageUrl);
      if (!response.ok) {
        throw new Error('Unable to fetch image from URL');
      }
      const blob = await response.blob();

      if (!blob.type.startsWith('image/')) {
        throw new Error('URL does not point to an image');
      }

      const file = new File([blob], 'remote-image', { type: blob.type });
      handleFile(file);
    } catch (err) {
      setError(err.message || 'Failed to load image from URL');
    }
  };

  // Convert image format using backend API
  const convertImage = async () => {
    if (!selectedFile) {
      setError('Please select an image first!');
      return;
    }

    setIsConverting(true);
    setConversionProgress(0);
    setError('');
    setRequireAccount(false);

    try {
      // Create FormData for file upload
      const formData = new FormData();
      formData.append('image', selectedFile);
      formData.append('format', selectedFormat.toLowerCase());
      formData.append('quality', quality.toString());

      // Simulate progress
      const progressInterval = setInterval(() => {
        setConversionProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 200);

      // Make API call to convert image
      const response = await fetch(`${API_BASE_URL}/images/convert`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: formData
      });

      clearInterval(progressInterval);
      setConversionProgress(100);

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          // Set the converted image URL from backend
          setConvertedImage(`${API_BASE_URL}/images/download/${data.conversionId}`);
        } else {
          throw new Error(data.message || 'Conversion failed');
        }
      } else if (response.status === 401) {
        setRequireAccount(true);
        throw new Error('Please log in to continue converting images');
      } else if (response.status === 429) {
        setRequireAccount(true);
        throw new Error('You\'ve reached your daily conversion limit. Upgrade your account to continue.');
      } else {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `Conversion failed (${response.status})`);
      }
    } catch (err) {
      console.error('Conversion error:', err);
      setError(err.message || 'Failed to convert image. Please try again.');
      setConversionProgress(0);
    } finally {
      setIsConverting(false);
    }
  };

  // Download converted image
  const downloadImage = () => {
    if (!convertedImage) return;

    // Create a temporary link to download from backend
    const link = document.createElement('a');
    link.href = convertedImage;
    link.download = `converted-image.${selectedFormat.toLowerCase()}`;
    link.target = '_blank'; // Open in new tab to handle download properly
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="App">
      {/* Header with user info and logout */}
      <div className="app-navbar">
        <div className="navbar-content">
          <h2>🎨 Brush Brain</h2>
          <div className="user-info">
            {user ? (
              <>
                <span>Welcome, {user.name}!</span>
                <button onClick={logout} className="logout-btn">Logout</button>
              </>
            ) : (
              <>
                <Link to="/login" className="auth-link">Sign In</Link>
                <Link to="/signup" className="auth-link signup-link">Sign Up</Link>
              </>
            )}
          </div>
        </div>
      </div>

      <header className="app-header">
        <h1>Professional Image Converter</h1>
        <p>Transform your images with professional quality conversion</p>
      </header>

      <main className="container">
        {/* Upload Section */}
        <div className="upload-section">
          <div className="upload-grid">
            <div
              className={`upload-area ${dragActive ? 'drag-active' : ''}`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
            >
              <label htmlFor="imageInput" className="upload-label">
                <div className="upload-content">
                  <span className="upload-icon">📸</span>
                  <span className="upload-text">
                    {dragActive ? 'Drop your image here!' : 'Click to choose or drag & drop an image'}
                  </span>
                  <span className="upload-subtext">Supports JPG, PNG, WebP, GIF, BMP, TIFF, SVG, and more</span>
                </div>
                <input
                  type="file"
                  id="imageInput"
                  ref={fileInputRef}
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="file-input"
                />
              </label>
            </div>

            <div className="url-loader">
              <label htmlFor="imageUrl" className="url-label">Load from URL</label>
              <input
                type="text"
                id="imageUrl"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="Paste image link (https://...)"
                className="url-input"
              />
              <button className="url-button" onClick={handleLoadUrl}>
                Load Image
              </button>
            </div>
          </div>

          {error && <div className="error-message">{error}</div>}
          {requireAccount && (
            <div className="account-prompt">
              <p>You’ve reached the free conversion limit.</p>
              <p>
                <Link to="/signup" className="prompt-link">Create an account</Link> to continue converting images.
              </p>
            </div>
          )}
        </div>

        {/* Image Preview */}
        {originalImage && (
          <div className="preview-container">
            <div className="preview-box">
              <h3>📷 Original Image</h3>
              <img src={originalImage} alt="Original" className="preview-image" />
            </div>
            
            {convertedImage && (
              <div className="preview-box">
                <h3>✨ Converted Image</h3>
                <img src={convertedImage} alt="Converted" className="preview-image" />
              </div>
            )}
          </div>
        )}

        {/* Controls */}
        <div className="controls">
          <div className="control-group">
            <label>🎯 Output Format</label>
            <select 
              value={selectedFormat} 
              onChange={(e) => setSelectedFormat(e.target.value)}
              className="format-select"
            >
              <option value="JPEG">📸 JPEG (.jpg) - Best for photos</option>
              <option value="JPG">📸 JPG (.jpg) - Best for photos</option>
              <option value="PNG">🎨 PNG (.png) - Best for graphics</option>
              <option value="WEBP">🌐 WebP (.webp) - Modern web format</option>
              <option value="GIF">🖼️ GIF (.gif) - Animated images</option>
              <option value="HEIC">📱 HEIC (.heic) - Apple format (coming soon)</option>
              <option value="HEIF">📱 HEIF (.heif) - High efficiency format (coming soon)</option>
              <option value="BMP">🖼️ BMP (.bmp) - Windows bitmap (coming soon)</option>
              <option value="TIFF">📄 TIFF (.tiff) - High quality (coming soon)</option>
              <option value="SVG">🎯 SVG (.svg) - Vector graphics (coming soon)</option>
              <option value="ICO">💻 ICO (.ico) - Icon format (coming soon)</option>
            </select>
          </div>

          <div className="control-group">
            <label>⚡ Quality: {quality}%</label>
            <input
              type="range"
              min="1"
              max="100"
              value={quality}
              onChange={(e) => setQuality(e.target.value)}
              className="quality-slider"
            />
            <div className="quality-hint">
              {quality < 50 ? 'Lower quality, smaller file' : quality < 80 ? 'Balanced quality & size' : 'High quality, larger file'}
            </div>
          </div>

          {isConverting && (
            <div className="progress-container">
              <div className="progress-bar">
                <div 
                  className="progress-fill" 
                  style={{ width: `${conversionProgress}%` }}
                ></div>
              </div>
              <span className="progress-text">{conversionProgress}% Converting...</span>
            </div>
          )}

          <button 
            onClick={convertImage} 
            disabled={isConverting || !originalImage || requireAccount}
            className="convert-button"
          >
            {isConverting ? '🔄 Converting...' : requireAccount ? 'Create Account to Continue' : '🚀 Convert Image'}
          </button>

          {convertedImage && (
            <button onClick={downloadImage} className="download-button">
              ⬇️ Download Converted Image
            </button>
          )}
        </div>

        {/* Features Section */}
        <div className="features-section">
          <h3>🌟 Why Choose Brush Brain?</h3>
          <div className="features-grid">
            <div className="feature-item">
              <span className="feature-icon">⚡</span>
              <h4>Lightning Fast</h4>
              <p>Convert images in seconds with our optimized engine</p>
            </div>
            <div className="feature-item">
              <span className="feature-icon">🎨</span>
              <h4>Multiple Formats</h4>
              <p>Support for JPEG, PNG, WebP, GIF, and more coming soon</p>
            </div>
            <div className="feature-item">
              <span className="feature-icon">📱</span>
              <h4>Responsive Design</h4>
              <p>Works perfectly on desktop, tablet, and mobile</p>
            </div>
            <div className="feature-item">
              <span className="feature-icon">🔒</span>
              <h4>Secure & Private</h4>
              <p>Your images are processed securely on our servers with enterprise-grade encryption</p>
            </div>
            <div className="feature-item">
              <span className="feature-icon">👤</span>
              <h4>Personal Account</h4>
              <p>Save your conversion history and preferences</p>
            </div>
            <div className="feature-item">
              <span className="feature-icon">🎯</span>
              <h4>High Quality</h4>
              <p>Maintain image quality with advanced algorithms</p>
            </div>
          </div>
        </div>

        {/* Supported Formats Info */}
        <div className="info-section">
          <h3>🔄 Supported Conversions</h3>
          <div className="format-grid">
            <span>📸 JPG ↔ JPEG</span>
            <span>🎨 PNG ↔ JPG</span>
            <span>🌐 WebP ↔ PNG</span>
            <span>🖼️ GIF ↔ JPG</span>
            <span>🖼️ BMP ↔ JPG (Soon)</span>
            <span>📄 TIFF ↔ PNG (Soon)</span>
            <span>🎯 SVG ↔ PNG (Soon)</span>
            <span>💻 ICO ↔ PNG (Soon)</span>
          </div>
        </div>
      </main>
    </div>
  );
};

// Main App Component with Routing
function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/" element={<ImageConverter />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
