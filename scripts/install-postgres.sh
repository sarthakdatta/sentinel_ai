#!/bin/bash

echo "🐘 Installing PostgreSQL..."

# Install PostgreSQL via Homebrew
brew install postgresql@14

# Start PostgreSQL service
echo "🚀 Starting PostgreSQL service..."
brew services start postgresql@14

# Wait a moment for service to start
sleep 3

# Create database
echo "📊 Creating database 'sentinel'..."
createdb sentinel 2>/dev/null || echo "Database might already exist or you may need to create it manually"

echo ""
echo "✅ PostgreSQL installation complete!"
echo ""
echo "Next steps:"
echo "1. Update your .env file with:"
echo "   DATABASE_URL=postgresql://localhost:5432/sentinel"
echo ""
echo "2. If the database wasn't created, run:"
echo "   createdb sentinel"
echo ""
echo "3. Run migrations:"
echo "   npm run db:migrate"
echo ""
echo "4. Seed the database:"
echo "   npm run db:seed"






