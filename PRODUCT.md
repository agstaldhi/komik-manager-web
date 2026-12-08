# Comic Gio (komik-web)

## Product Overview
Comic Gio is a personal comic, manga, and manhwa reading tracker. Admin users sign in with Google to add, edit, inline-update episodes, manage catalog flags, and import or export JSON/CSV backups. Guests browse the public catalog in view-only mode.

## Surface Mode
- **Mode:** Operate (daily catalog and reading-progress tool).
- **UX Priorities:** Fast scanability, one-handed mobile ergonomics, inline episode updates without leaving the list, and clean separation between view-only guests and full admin management.

## Real Data Model (`comics` in Supabase)
- `id`: Unique UUID
- `title`: Primary comic title
- `alternativeTitles`: Array of alternative titles
- `episode`: Last read episode number
- `link`: External reading URL
- `isNSFW`: Adult flag (restricted to authenticated admin)
- `thumbnail`: Optional cover image URL
- `updatedAt`: Last update timestamp
