#!/bin/bash

echo "🚀 Setting up Sentinel.ai..."

# Check if .env exists
if [ ! -f .env ]; then
    echo "📝 Creating .env file from .env.example..."
    cp .env.example .env
    echo "⚠️  Please update .env with your configuration"
else
    echo "✅ .env file already exists"
fi

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Install Playwright browsers
echo "🌐 Installing Playwright browsers..."
npx playwright install chromium

# Check if database is set up
echo "🗄️  Setting up database..."
echo "⚠️  Make sure PostgreSQL is running and DATABASE_URL is set in .env"
read -p "Press enter to continue with database migration..."

# Run migrations
echo "📊 Running database migrations..."
npm run db:migrate

# Seed database
echo "🌱 Seeding database with laws and rules..."
npm run db:seed

echo "✅ Setup complete!"
echo ""
echo "Next steps:"
echo "1. Update .env with your configuration"
echo "2. Start the backend: npm run server"
echo "3. Start the frontend: npm run dev"
echo ""
echo "Backend will run on http://localhost:3001"
echo "Frontend will run on http://localhost:3000"






