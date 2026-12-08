# Comic Gio

A personal web archive for tracking comic, manga, and manhwa reading progress. Built with React, Vite, Tailwind CSS, and Supabase.

## Features

- Manage comic titles, alternative titles, reading links, covers, and last-read episodes
- Responsive catalog table with live search, filters, sorting, inline episode editing, bulk actions, and incremental loading
- Home shelf highlighting the latest comic read, archive counts, and recent updates
- JSON and CSV batch import/export with local duplicate detection across titles and links
- Role-based access with Google sign-in for editing and anonymous Guest Mode for read-only browsing
- Light and dark themes

## Tech Stack

- React 19, Vite, JavaScript
- Tailwind CSS v3, Framer Motion, Lucide React
- Supabase (PostgreSQL, Google OAuth, Anonymous Auth)

## Local Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a `.env` file in the project root:

   ```env
   VITE_SUPABASE_URL=your_supabase_project_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   VITE_ADMIN_EMAIL=your_admin_google_email
   ```

3. Start the development server:

   ```bash
   npm run dev
   ```

4. Build for production:

   ```bash
   npm run build
   ```

## JSON Import Format

```json
[
  {
    "title": "Solo Leveling",
    "alternativeTitles": ["Na Honjaman Level Up"],
    "episode": 120,
    "link": "https://example.com/solo-leveling",
    "thumbnail": "https://example.com/cover.jpg"
  }
]
```
