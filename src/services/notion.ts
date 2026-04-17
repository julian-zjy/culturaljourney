import {
  buildNotionCheckInPayload,
  type BuildNotionCheckInPayloadInput,
} from '../lib/notion.ts';

export async function saveCheckInToNotion(input: BuildNotionCheckInPayloadInput): Promise<void> {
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
