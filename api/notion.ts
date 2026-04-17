import { buildNotionPageProperties, type NotionCheckInPayload } from '../src/lib/notion.ts';

interface RequestLike {
  method?: string;
  body?: unknown;
}

interface ResponseLike {
  status: (code: number) => ResponseLike;
  json: (body: unknown) => void;
}

function isNotionCheckInPayload(value: unknown): value is NotionCheckInPayload {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const payload = value as Record<string, unknown>;
  return (
    typeof payload.userName === 'string' &&
    typeof payload.userLanguage === 'string' &&
    typeof payload.userLatitude === 'number' &&
    typeof payload.userLongitude === 'number' &&
    typeof payload.checkInTime === 'string' &&
    typeof payload.matchedRegion === 'string' &&
    typeof payload.regionSaying === 'string' &&
    typeof payload.sayingLanguage === 'string' &&
    typeof payload.sayingTranslation === 'string' &&
    typeof payload.sayingMeaning === 'string'
  );
}

export default async function handler(req: RequestLike, res: ResponseLike) {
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

  if (!isNotionCheckInPayload(req.body)) {
    res.status(400).json({ error: 'Invalid Notion payload' });
    return;
  }

  const notionResponse = await fetch('https://api.notion.com/v1/pages', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${notionApiKey}`,
      'Notion-Version': '2022-06-28',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      parent: {
        database_id: notionDatabaseId,
      },
      properties: buildNotionPageProperties(req.body),
    }),
  });

  if (!notionResponse.ok) {
    const errorText = await notionResponse.text();
    res.status(notionResponse.status).json({
      error: 'Failed to create Notion page',
      details: errorText,
    });
    return;
  }

  const result = await notionResponse.json();
  res.status(200).json({ ok: true, id: result.id });
}
