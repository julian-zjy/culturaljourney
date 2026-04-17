import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export interface CulturalSaying {
  country: string;
  city: string;
  language: string;
  saying: string;
  translation: string;
  context: string;
  localTime: string;
  lat: number;
  lng: number;
}

export async function getCulturalSaying(utcOffset: number): Promise<CulturalSaying> {
  const prompt = `Find a country or major city where the current UTC offset is ${utcOffset} hours (so it is currently 9:00 AM there). 
  Provide a popular saying or proverb in the local language of that place, its English translation, and a brief cultural context.
  Also provide the approximate latitude and longitude for this location.
  
  Return the result in JSON format.`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          country: { type: Type.STRING },
          city: { type: Type.STRING },
          language: { type: Type.STRING },
          saying: { type: Type.STRING },
          translation: { type: Type.STRING },
          context: { type: Type.STRING },
          localTime: { type: Type.STRING, description: "The time in that location, which should be 9:00 AM" },
          lat: { type: Type.NUMBER },
          lng: { type: Type.NUMBER },
        },
        required: ["country", "city", "language", "saying", "translation", "context", "localTime", "lat", "lng"],
      },
    },
  });

  return JSON.parse(response.text);
}

export async function generateUiImage(uiDescription: string): Promise<string | null> {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            text: `A professional, high-quality UI design mockup for a mobile app called "Global 9AM". ${uiDescription}. Modern, clean, atmospheric background, elegant typography.`,
          },
        ],
      },
    });

    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
  } catch (error) {
    console.error("Image generation failed:", error);
  }
  return null;
}
