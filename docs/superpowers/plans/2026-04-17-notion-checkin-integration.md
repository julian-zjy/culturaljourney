# Notion Check-In Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Save each successful check-in to the user's real Notion database through a Vercel serverless endpoint without changing the existing React UI.

**Architecture:** Keep the current React check-in and saying-generation flow in place, add a shared mapping layer that converts existing app data into the exact Notion schema, and send that payload to a new `api/notion.ts` Vercel function. The serverless function reads `NOTION_API_KEY` and `NOTION_DATABASE_ID` from environment variables and creates the Notion database entry.

**Tech Stack:** React 19, Vite, TypeScript, Vercel Serverless Functions, Node `fetch`, Node test runner via `tsx`

---

### Task 1: Define and verify the shared Notion payload mapping

**Files:**
- Create: `src/lib/notion.ts`
- Create: `src/lib/notion.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildNotionCheckInPayload } from './notion';

test('buildNotionCheckInPayload maps app data into the exact Notion schema', () => {
  const payload = buildNotionCheckInPayload({
    checkInData: {
      timestamp: new Date('2026-04-17T01:23:45.000Z'),
      location: {
        latitude: 25.033,
        longitude: 121.5654,
      },
    },
    culturalSaying: {
      country: 'Japan',
      city: 'Tokyo',
      language: 'Japanese',
      saying: '早起きは三文の徳',
      translation: 'The early bird gets the worm',
      context: 'Starting early brings small but meaningful rewards.',
      localTime: '09:00',
      lat: 35.6762,
      lng: 139.6503,
    },
    userLanguage: 'en-US',
    userName: 'Guest User',
  });

  assert.deepEqual(payload, {
    userName: 'Guest User',
    userLanguage: 'en-US',
    userLatitude: 25.033,
    userLongitude: 121.5654,
    checkInTime: '2026-04-17T01:23:45.000Z',
    matchedRegion: 'Tokyo, Japan',
    regionSaying: '早起きは三文の徳',
    sayingLanguage: 'Japanese',
    sayingTranslation: 'The early bird gets the worm',
    sayingMeaning: 'Starting early brings small but meaningful rewards.',
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx tsx --test src/lib/notion.test.ts`
Expected: FAIL because `./notion` does not exist yet.

- [ ] **Step 3: Write minimal implementation**

```ts
export interface NotionCheckInPayload {
  userName: string;
  userLanguage: string;
  userLatitude: number;
  userLongitude: number;
  checkInTime: string;
  matchedRegion: string;
  regionSaying: string;
  sayingLanguage: string;
  sayingTranslation: string;
  sayingMeaning: string;
}

export function buildNotionCheckInPayload(input: BuildNotionCheckInPayloadInput): NotionCheckInPayload {
  return {
    userName: input.userName,
    userLanguage: input.userLanguage,
    userLatitude: input.checkInData.location.latitude,
    userLongitude: input.checkInData.location.longitude,
    checkInTime: input.checkInData.timestamp.toISOString(),
    matchedRegion: `${input.culturalSaying.city}, ${input.culturalSaying.country}`,
    regionSaying: input.culturalSaying.saying,
    sayingLanguage: input.culturalSaying.language,
    sayingTranslation: input.culturalSaying.translation,
    sayingMeaning: input.culturalSaying.context,
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx tsx --test src/lib/notion.test.ts`
Expected: PASS

### Task 2: Add the client-side Notion save helper

**Files:**
- Create: `src/services/notion.ts`
- Modify: `src/App.tsx`

- [ ] **Step 1: Write the failing integration call expectation in `src/lib/notion.test.ts` or a new client helper test**

```ts
test('saveCheckInToNotion posts the mapped payload to /api/notion', async () => {
  let capturedUrl = '';
  let capturedBody = '';

  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    capturedUrl = String(input);
    capturedBody = String(init?.body ?? '');
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  };

  try {
    await saveCheckInToNotion(mockInput);
    assert.equal(capturedUrl, '/api/notion');
    assert.deepEqual(JSON.parse(capturedBody), expectedPayload);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
```

- [ ] **Step 2: Run targeted test to verify it fails**

Run: `npx tsx --test src/lib/notion.test.ts`
Expected: FAIL because `saveCheckInToNotion` does not exist yet.

- [ ] **Step 3: Write minimal implementation**

```ts
export async function saveCheckInToNotion(input: SaveCheckInToNotionInput): Promise<void> {
  const payload = buildNotionCheckInPayload(input);
  const response = await fetch('/api/notion', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error('Failed to save check-in to Notion');
  }
}
```

- [ ] **Step 4: Update `src/App.tsx` to call the helper only after `getCulturalSaying` succeeds**

```ts
const saying = await getCulturalSaying(offset);
setCulturalSaying(saying);

await saveCheckInToNotion({
  checkInData: newCheckInData,
  culturalSaying: saying,
  userLanguage: navigator.language,
  userName: 'Guest User',
});
```

- [ ] **Step 5: Run targeted test to verify it passes**

Run: `npx tsx --test src/lib/notion.test.ts`
Expected: PASS

### Task 3: Add the Vercel Notion serverless endpoint

**Files:**
- Create: `api/notion.ts`

- [ ] **Step 1: Write the failing handler test or validate by calling the extracted property builder in isolation**

```ts
test('buildNotionPageProperties shapes the payload for the Notion API', () => {
  assert.deepEqual(buildNotionPageProperties(expectedPayload), {
    userName: { title: [{ text: { content: 'Guest User' } }] },
    userLanguage: { rich_text: [{ text: { content: 'en-US' } }] },
    userLatitude: { number: 25.033 },
    userLongitude: { number: 121.5654 },
    checkInTime: { date: { start: '2026-04-17T01:23:45.000Z' } },
    matchedRegion: { rich_text: [{ text: { content: 'Tokyo, Japan' } }] },
    regionSaying: { rich_text: [{ text: { content: '早起きは三文の徳' } }] },
    sayingLanguage: { rich_text: [{ text: { content: 'Japanese' } }] },
    sayingTranslation: { rich_text: [{ text: { content: 'The early bird gets the worm' } }] },
    sayingMeaning: { rich_text: [{ text: { content: 'Starting early brings small but meaningful rewards.' } }] },
  });
});
```

- [ ] **Step 2: Run the targeted test to verify it fails**

Run: `npx tsx --test src/lib/notion.test.ts`
Expected: FAIL because the property builder does not exist yet.

- [ ] **Step 3: Write the endpoint**

```ts
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const notionApiKey = process.env.NOTION_API_KEY;
  const notionDatabaseId = process.env.NOTION_DATABASE_ID;

  if (!notionApiKey || !notionDatabaseId) {
    res.status(500).json({ error: 'Missing Notion environment variables' });
    return;
  }

  const response = await fetch('https://api.notion.com/v1/pages', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${notionApiKey}`,
      'Notion-Version': '2022-06-28',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      parent: { database_id: notionDatabaseId },
      properties: buildNotionPageProperties(req.body),
    }),
  });
```

- [ ] **Step 4: Run the targeted test to verify the property builder passes**

Run: `npx tsx --test src/lib/notion.test.ts`
Expected: PASS

### Task 4: Update local env and deployment docs

**Files:**
- Modify: `.env.example`
- Modify: `README.md`

- [ ] **Step 1: Add the missing env variables**

```dotenv
NOTION_API_KEY="MY_NOTION_API_KEY"
NOTION_DATABASE_ID="MY_NOTION_DATABASE_ID"
```

- [ ] **Step 2: Document the Vercel deployment requirement**

```md
For Vercel, configure these project environment variables:
- `GEMINI_API_KEY`
- `NOTION_API_KEY`
- `NOTION_DATABASE_ID`
```

- [ ] **Step 3: Run verification**

Run: `npm run lint`
Expected: TypeScript passes with no errors.

Run: `npm run build`
Expected: Vite production build succeeds.
