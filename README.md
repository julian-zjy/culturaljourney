<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/72271c40-406e-4247-9373-69faed109df9

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set these values in `.env.local`:
   - `GEMINI_API_KEY`
   - `NOTION_API_KEY`
   - `NOTION_DATABASE_ID`
3. Run the app:
   `npm run dev`

## Vercel Deployment

Set these environment variables in your Vercel project before deploying:

- `GEMINI_API_KEY`
- `NOTION_API_KEY`
- `NOTION_DATABASE_ID`

The React app posts successful check-ins to `/api/notion`, and Vercel serves [`api/notion.ts`](/Users/jiu/Downloads/global-9am-check-in/api/notion.ts) as the serverless function that writes to your Notion database.
