#!/bin/bash
# MS365 Email Setup Script for Sentinel
# This script helps you configure MS365 email settings for your Sentinel instance

set -e

echo "=========================================="
echo "Sentinel MS365 Email Configuration"
echo "=========================================="
echo ""

# Check if we're setting up for Fly.io or local
echo "Where are you setting up email?"
echo "1) Local development (.env file)"
echo "2) Production (Fly.io secrets)"
read -p "Enter choice (1 or 2): " SETUP_LOCATION

# Get email credentials
read -p "Enter your MS365 email address (e.g., noreply@sentinel-agency.com): " MS365_EMAIL
read -sp "Enter your MS365 password: " MS365_PASS
echo ""
read -p "Enter 'From' name (e.g., Sentinel Agency): " FROM_NAME

# Set defaults
SMTP_HOST="smtp.office365.com"
SMTP_PORT="587"
SMTP_SECURE="false"
EMAIL_FROM="${FROM_NAME} <${MS365_EMAIL}>"

echo ""
echo "Configuration Summary:"
echo "------------------------------------"
echo "SMTP Host:    $SMTP_HOST"
echo "SMTP Port:    $SMTP_PORT"
echo "SMTP Secure:  $SMTP_SECURE"
echo "SMTP User:    $MS365_EMAIL"
echo "Email From:   $EMAIL_FROM"
echo "------------------------------------"
echo ""

read -p "Does this look correct? (y/n): " CONFIRM

if [ "$CONFIRM" != "y" ]; then
    echo "Setup cancelled."
    exit 0
fi

echo ""

# Setup based on location
if [ "$SETUP_LOCATION" == "1" ]; then
    # Local development - update .env file
    ENV_FILE=".env"
    
    if [ ! -f "$ENV_FILE" ]; then
        echo "Creating new .env file..."
        touch "$ENV_FILE"
    fi
    
    echo "Updating $ENV_FILE..."
    
    # Remove old email config if exists
    sed -i.bak '/^SMTP_HOST=/d' "$ENV_FILE" 2>/dev/null || true
    sed -i.bak '/^SMTP_PORT=/d' "$ENV_FILE" 2>/dev/null || true
    sed -i.bak '/^SMTP_SECURE=/d' "$ENV_FILE" 2>/dev/null || true
    sed -i.bak '/^SMTP_USER=/d' "$ENV_FILE" 2>/dev/null || true
    sed -i.bak '/^SMTP_PASS=/d' "$ENV_FILE" 2>/dev/null || true
    sed -i.bak '/^EMAIL_FROM=/d' "$ENV_FILE" 2>/dev/null || true
    
    # Add new email config
    cat >> "$ENV_FILE" << EOF

# MS365 Email Configuration
SMTP_HOST=$SMTP_HOST
SMTP_PORT=$SMTP_PORT
SMTP_SECURE=$SMTP_SECURE
SMTP_USER=$MS365_EMAIL
SMTP_PASS=$MS365_PASS
EMAIL_FROM=$EMAIL_FROM
EOF
    
    echo "✅ Email configuration added to .env file"
    echo ""
    echo "Next steps:"
    echo "1. Restart your server: npm run server"
    echo "2. Test by completing a scan with a paid account"
    echo "3. Check logs for: '📧 Sending scan report to...'"
    
elif [ "$SETUP_LOCATION" == "2" ]; then
    # Production - set Fly.io secrets
    echo "Setting Fly.io secrets..."
    
    # Check if flyctl is installed
    if ! command -v fly &> /dev/null; then
        echo "Error: Fly CLI not found. Please install it first:"
        echo "  https://fly.io/docs/hands-on/install-flyctl/"
        exit 1
    fi
    
    # Check if we're logged in
    if ! fly auth whoami &> /dev/null; then
        echo "Please log in to Fly.io first:"
        echo "  fly auth login"
        exit 1
    fi
    
    # Ask for app name
    read -p "Enter your Fly.io app name (default: sentinel-api): " FLY_APP
    FLY_APP=${FLY_APP:-sentinel-api}
    
    echo "Setting secrets for app: $FLY_APP"
    
    fly secrets set \
        SMTP_HOST="$SMTP_HOST" \
        SMTP_PORT="$SMTP_PORT" \
        SMTP_SECURE="$SMTP_SECURE" \
        SMTP_USER="$MS365_EMAIL" \
        SMTP_PASS="$MS365_PASS" \
        EMAIL_FROM="$EMAIL_FROM" \
        -a "$FLY_APP"
    
    echo ""
    echo "✅ Email configuration set in Fly.io"
    echo ""
    echo "Next steps:"
    echo "1. Deploy your code: git push"
    echo "2. Monitor logs: fly logs -a $FLY_APP"
    echo "3. Test by completing a scan with a paid account"
    
else
    echo "Invalid choice. Setup cancelled."
    exit 1
fi

echo ""
echo "=========================================="
echo "Setup Complete!"
echo "=========================================="
