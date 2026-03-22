#!/bin/bash

echo "🚀 Deploying Brush Brain to Vercel..."

# Check if Vercel CLI is installed
if ! command -v vercel &> /dev/null; then
    echo "Installing Vercel CLI..."
    npm install -g vercel
fi

# Check if user is logged in to Vercel
if ! vercel whoami &> /dev/null; then
    echo "Please login to Vercel:"
    vercel login
fi

# Deploy to Vercel
echo "Deploying to Vercel..."
vercel --prod

echo "✅ Deployment complete!"
echo "Don't forget to set your environment variables in the Vercel dashboard:"
echo "- MONGODB_URI"
echo "- JWT_SECRET"
echo "- JWT_EXPIRE"
echo "- FREE_CONVERSIONS_LIMIT"
echo "- PREMIUM_CONVERSIONS_LIMIT"