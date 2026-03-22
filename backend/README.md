# Brush Brain Backend

A Node.js/Express backend API for the Brush Brain Image Converter application.

## Features

- 🔐 User authentication with JWT
- 🖼️ Image format conversion (JPEG, PNG, WebP, GIF, BMP, TIFF)
- 📊 Conversion tracking and limits
- 👤 User management and profiles
- 📈 Usage statistics and analytics
- 🔒 Security with Helmet and rate limiting
- 📁 File upload handling with Multer
- 🗃️ MongoDB database integration

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose
- **Authentication**: JWT (JSON Web Tokens)
- **Image Processing**: Sharp
- **File Uploads**: Multer
- **Security**: Helmet, CORS, bcryptjs
- **Validation**: express-validator

## Getting Started

### Prerequisites

- Node.js (v14 or higher)
- MongoDB (local or cloud instance)
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd brush-brain/backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Setup**
   - Copy `.env` file and update the values:
   ```bash
   cp .env .env.local
   ```

   Update the following variables in `.env.local`:
   ```env
   NODE_ENV=development
   PORT=5000
   MONGODB_URI=mongodb://localhost:27017/brush-brain
   JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
   JWT_EXPIRE=7d
   FRONTEND_URL=http://localhost:3000
   ```

4. **Start MongoDB**
   - Make sure MongoDB is running on your system
   - Or use a cloud MongoDB service like MongoDB Atlas

5. **Run the server**
   ```bash
   # Development mode with auto-restart
   npm run dev

   # Production mode
   npm start
   ```

The server will start on `http://localhost:5000`

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user
- `POST /api/auth/logout` - Logout user

### Images
- `POST /api/images/convert` - Convert image format
- `GET /api/images/download/:filename` - Download converted image
- `GET /api/images/history` - Get conversion history
- `DELETE /api/images/:id` - Delete conversion

### Users
- `GET /api/users/profile` - Get user profile
- `PUT /api/users/profile` - Update user profile
- `PUT /api/users/change-password` - Change password
- `GET /api/users/stats` - Get user statistics
- `DELETE /api/users/account` - Delete account

### Health Check
- `GET /api/health` - Server health check

## Project Structure

```
backend/
├── middleware/
│   └── auth.js              # Authentication middleware
├── models/
│   ├── User.js              # User model
│   └── Conversion.js        # Conversion tracking model
├── routes/
│   ├── auth.js              # Authentication routes
│   ├── images.js            # Image processing routes
│   └── users.js             # User management routes
├── uploads/                 # Uploaded files directory
│   ├── originals/           # Original images
│   └── converted/           # Converted images
├── .env                     # Environment variables
├── package.json             # Dependencies and scripts
├── server.js                # Main server file
└── README.md               # This file
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `NODE_ENV` | Environment mode | `development` |
| `PORT` | Server port | `5000` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://localhost:27017/brush-brain` |
| `JWT_SECRET` | JWT signing secret | (required) |
| `JWT_EXPIRE` | JWT expiration time | `7d` |
| `FRONTEND_URL` | Frontend application URL | `http://localhost:3000` |
| `MAX_FILE_SIZE` | Maximum file upload size (bytes) | `10485760` (10MB) |
| `ALLOWED_FILE_TYPES` | Comma-separated allowed MIME types | `image/jpeg,image/png,image/webp,image/gif,image/bmp,image/tiff` |
| `FREE_CONVERSIONS_LIMIT` | Daily free conversions limit | `10` |
| `PREMIUM_CONVERSIONS_LIMIT` | Daily premium conversions limit | `1000` |

## Security Features

- **Helmet**: Security headers
- **CORS**: Cross-origin resource sharing
- **Rate Limiting**: API rate limiting
- **Input Validation**: Request validation with express-validator
- **Password Hashing**: bcryptjs for secure password storage
- **JWT Authentication**: Secure token-based authentication
- **File Type Validation**: Strict file upload validation

## Development

### Available Scripts

- `npm start` - Start production server
- `npm run dev` - Start development server with nodemon
- `npm test` - Run tests

### Testing

```bash
npm test
```

### Code Style

This project uses ESLint for code linting. Make sure to run:

```bash
npm run lint
```

## Deployment

### Environment Setup for Production

1. Set `NODE_ENV=production`
2. Use a strong `JWT_SECRET`
3. Configure MongoDB connection string
4. Set up proper CORS origins
5. Configure file storage (consider cloud storage for production)

### Docker Deployment

```dockerfile
FROM node:16-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 5000
CMD ["npm", "start"]
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For support, please contact the development team or create an issue in the repository.