#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

console.log('🚀 Setting up Brush Brain Backend...\n');

// Create uploads directories
const dirs = [
  'uploads',
  'uploads/originals',
  'uploads/converted'
];

dirs.forEach(dir => {
  const dirPath = path.join(__dirname, dir);
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
    console.log(`✅ Created directory: ${dir}`);
  } else {
    console.log(`ℹ️  Directory already exists: ${dir}`);
  }
});

// Check if .env exists
const envPath = path.join(__dirname, '.env');
if (!fs.existsSync(envPath)) {
  console.log('\n⚠️  .env file not found!');
  console.log('Please create a .env file with the following variables:');
  console.log('NODE_ENV=development');
  console.log('PORT=5000');
  console.log('MONGODB_URI=mongodb://localhost:27017/brush-brain');
  console.log('JWT_SECRET=your-super-secret-jwt-key-change-this-in-production');
  console.log('JWT_EXPIRE=7d');
  console.log('FRONTEND_URL=http://localhost:3000');
} else {
  console.log('✅ .env file found');
}

console.log('\n🎉 Backend setup complete!');
console.log('\nNext steps:');
console.log('1. Make sure MongoDB is running');
console.log('2. Run: npm install');
console.log('3. Run: npm run dev');
console.log('\n📖 Check README.md for detailed setup instructions');