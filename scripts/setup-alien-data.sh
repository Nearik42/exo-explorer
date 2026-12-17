#!/usr/bin/env bash
# setup-alien-data.sh
# Pull alien images from Cloudflare R2 or fall back to demo aliens.
#
# Usage:
#   ./scripts/setup-alien-data.sh
#
# Environment variables (see .env.example):
#   R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY,
#   R2_BUCKET_NAME, R2_PUBLIC_URL

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
PUBLIC_DIR="$PROJECT_DIR/public"
ALIENS_DIR="$PUBLIC_DIR/aliens"
DEMO_DIR="$PUBLIC_DIR/demo-aliens"

echo "=== Alien Data Setup ==="

# Check if R2 credentials are configured
if [[ -z "${R2_ACCOUNT_ID:-}" || -z "${R2_ACCESS_KEY_ID:-}" || -z "${R2_SECRET_ACCESS_KEY:-}" ]]; then
    echo ""
    echo "R2 credentials not configured."
    echo "Using demo aliens from $DEMO_DIR"
    echo ""
    echo "To use R2 storage:"
    echo "  1. Copy .env.example to .env.local"
    echo "  2. Fill in R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY"
    echo "  3. Set R2_BUCKET_NAME (default: exo-explorer-aliens)"
    echo "  4. Re-run this script"
    echo ""

    # Ensure demo directory exists
    if [[ ! -d "$DEMO_DIR" ]]; then
        echo "Warning: Demo aliens directory not found at $DEMO_DIR"
        echo "The app will use placeholder images."
    else
        echo "Demo aliens ready at $DEMO_DIR"
    fi

    exit 0
fi

BUCKET="${R2_BUCKET_NAME:-exo-explorer-aliens}"
ENDPOINT="https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com"

echo "Syncing from R2 bucket: $BUCKET"
echo "Endpoint: $ENDPOINT"

# Create aliens directory
mkdir -p "$ALIENS_DIR"

# Sync using AWS CLI with R2 endpoint
if ! command -v aws &> /dev/null; then
    echo "Error: AWS CLI not installed. Install with: pip install awscli"
    echo "Falling back to demo aliens."
    exit 1
fi

AWS_ACCESS_KEY_ID="$R2_ACCESS_KEY_ID" \
AWS_SECRET_ACCESS_KEY="$R2_SECRET_ACCESS_KEY" \
aws s3 sync "s3://$BUCKET/aliens/" "$ALIENS_DIR/" \
    --endpoint-url "$ENDPOINT" \
    --no-sign-request=false

ALIEN_COUNT=$(find "$ALIENS_DIR" -type f -name "*.png" -o -name "*.jpg" -o -name "*.webp" | wc -l)
echo ""
echo "Synced $ALIEN_COUNT alien images to $ALIENS_DIR"
echo "Done."
