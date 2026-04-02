# Meta Ads Bulk Uploader

Upload dozens of Facebook/Instagram ads in minutes instead of hours.

Free tool — no subscriptions, no limits. Run it yourself.

## Features

- **Drag & drop** images and videos, upload in bulk
- **Text variations** — up to 5 primary texts, headlines, descriptions per batch
- **Auto-rotation** — Meta automatically tests your text combinations
- **Create ad sets** on the fly by copying settings from existing ones
- **WebP auto-conversion** — WebP/BMP/TIFF files converted to JPEG automatically
- **Upload history** — track all your batches with status and error details
- **Dark theme** — easy on the eyes during late-night campaign builds

## Quick Start

### Option A: Replit (Easiest)

1. Import this repo into [Replit](https://replit.com)
2. Replit auto-provisions a PostgreSQL database
3. Run `npm run db:push` in the shell to create tables
4. Hit **Run** — the app starts on port 3000

### Option B: Local Setup

```bash
git clone <this-repo>
cd meta-ads-bulk-uploader
npm install

# Set up PostgreSQL and add your connection string
cp .env.example .env
# Edit .env with your DATABASE_URL

# Create database tables
npm run db:push

# Run in dev mode
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Before You Start

> **Your Meta app MUST be published (Live mode).** Development mode cannot create ads. This is the #1 gotcha.

See [META-APP-SETUP.md](./META-APP-SETUP.md) for the full setup guide.

## Tech Stack

- **Next.js** (App Router) + TypeScript
- **Tailwind CSS** — dark zinc theme
- **Drizzle ORM** + PostgreSQL
- **Meta Marketing API v22.0**
- **Sharp** — image format conversion

## How It Works

1. **Settings** — paste your Meta access token, select ad account + page
2. **Upload** — drag & drop creatives, add copy variations, pick CTA
3. **Launch** — select campaign + ad set, hit launch
4. Each creative becomes its own ad with your text variations

## Support

Join [Scale AI on Skool](https://www.skool.com/scale-ai) for help and community support.
