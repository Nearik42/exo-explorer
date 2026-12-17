Demo Aliens Directory
=====================

This directory contains demo alien images used as fallbacks when
Cloudflare R2 storage is not configured.

When running locally without R2 credentials, the app will look here
for placeholder alien images.

To set up R2 storage for production alien images:
1. Copy .env.example to .env.local
2. Fill in your R2 credentials
3. Run: ./scripts/setup-alien-data.sh

The alien images are generated via fal.ai using the ExoLife
design-your-alien feature. Each alien is unique to the planet
it was designed for.
