import type { CulturalSaying } from '../services/gemini.ts';

export interface CheckInDataForNotion {
  timestamp: Date;
  location: {
    latitude: number;
    longitude: number;
  };
}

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

export interface BuildNotionCheckInPayloadInput {
  checkInData: CheckInDataForNotion;
  culturalSaying: CulturalSaying;
  userLanguage: string;
  userName: string;
}

function buildTextProperty(content: string) {
  return {
    rich_text: [
      {
        text: {
          content,
        },
      },
    ],
  };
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

export function buildNotionPageProperties(payload: NotionCheckInPayload) {
  return {
    userName: {
      title: [
        {
          text: {
            content: payload.userName,
          },
        },
      ],
    },
    userLanguage: buildTextProperty(payload.userLanguage),
    userLatitude: {
      number: payload.userLatitude,
    },
    userLongitude: {
      number: payload.userLongitude,
    },
    checkInTime: {
      date: {
        start: payload.checkInTime,
      },
    },
    matchedRegion: buildTextProperty(payload.matchedRegion),
    regionSaying: buildTextProperty(payload.regionSaying),
    sayingLanguage: buildTextProperty(payload.sayingLanguage),
    sayingTranslation: buildTextProperty(payload.sayingTranslation),
    sayingMeaning: buildTextProperty(payload.sayingMeaning),
  };
}
