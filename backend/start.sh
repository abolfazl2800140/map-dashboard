#!/bin/bash

echo "🚀 Starting News Intelligence Dashboard Backend..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18+ first."
    exit 1
fi

# Check if PostgreSQL is running
if ! pg_isready &> /dev/null; then
    echo "❌ PostgreSQL is not running. Please start PostgreSQL first."
    exit 1
fi

# Install dependencies if node_modules doesn't exist
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
fi

# Check if .env file exists
if [ ! -f ".env" ]; then
    echo "⚙️ Creating .env file from template..."
    cp .env.example .env
    echo "📝 Please edit .env file with your configuration before continuing."
    echo "Press Enter when ready..."
    read
fi

# Build TypeScript
echo "🔨 Building TypeScript..."
npm run build

# Run database migration
echo "🗄️ Running database migration..."
npm run db:migrate

# Ask if user wants to seed database
echo "🌱 Do you want to seed the database with sample data? (y/n)"
read -r response
if [[ "$response" =~ ^([yY][eE][sS]|[yY])$ ]]; then
    npm run db:seed
fi

# Create logs directory
mkdir -p logs

echo "✅ Setup completed successfully!"
echo ""
echo "🎯 To start the server:"
echo "   Development: npm run dev"
echo "   Production:  npm start"
echo ""
echo "📚 API Documentation: http://localhost:3001/health"
echo "🔗 Default Admin: admin@example.com / admin123"
echo "🔗 Default User: user@example.com / user123"