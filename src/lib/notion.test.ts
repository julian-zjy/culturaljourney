import assert from 'node:assert/strict';
import test from 'node:test';

import {
  buildNotionCheckInPayload,
  buildNotionPageProperties,
  type BuildNotionCheckInPayloadInput,
  type NotionCheckInPayload,
} from './notion.ts';
import { saveCheckInToNotion } from '../services/notion.ts';

const mockInput: BuildNotionCheckInPayloadInput = {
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
};

const expectedPayload: NotionCheckInPayload = {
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
};

test('buildNotionCheckInPayload maps app data into the exact Notion schema', () => {
  const payload = buildNotionCheckInPayload(mockInput);

  assert.deepEqual(payload, expectedPayload);
});

test('saveCheckInToNotion posts the mapped payload to /api/notion', async () => {
  let capturedUrl = '';
  let capturedMethod = '';
  let capturedContentType = '';
  let capturedBody = '';

  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    capturedUrl = String(input);
    capturedMethod = String(init?.method ?? '');
    capturedContentType = String((init?.headers as Record<string, string>)?.['Content-Type'] ?? '');
    capturedBody = String(init?.body ?? '');

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  try {
    await saveCheckInToNotion(mockInput);
  } finally {
    globalThis.fetch = originalFetch;
  }

  assert.equal(capturedUrl, '/api/notion');
  assert.equal(capturedMethod, 'POST');
  assert.equal(capturedContentType, 'application/json');
  assert.deepEqual(JSON.parse(capturedBody), expectedPayload);
});

test('buildNotionPageProperties shapes the payload for the Notion API', () => {
  const properties = buildNotionPageProperties(expectedPayload);

  assert.deepEqual(properties, {
    userName: {
      title: [{ text: { content: 'Guest User' } }],
    },
    userLanguage: {
      rich_text: [{ text: { content: 'en-US' } }],
    },
    userLatitude: {
      number: 25.033,
    },
    userLongitude: {
      number: 121.5654,
    },
    checkInTime: {
      date: { start: '2026-04-17T01:23:45.000Z' },
    },
    matchedRegion: {
      rich_text: [{ text: { content: 'Tokyo, Japan' } }],
    },
    regionSaying: {
      rich_text: [{ text: { content: '早起きは三文の徳' } }],
    },
    sayingLanguage: {
      rich_text: [{ text: { content: 'Japanese' } }],
    },
    sayingTranslation: {
      rich_text: [{ text: { content: 'The early bird gets the worm' } }],
    },
    sayingMeaning: {
      rich_text: [{ text: { content: 'Starting early brings small but meaningful rewards.' } }],
    },
  });
});
