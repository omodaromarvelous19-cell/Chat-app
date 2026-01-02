
import { GoogleGenAI, GenerateContentResponse, Type } from "@google/genai";
import { Message, Role } from "../types";

// Always use process.env.API_KEY directly as per guidelines
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

export const MODELS = {
  FAST: 'gemini-3-flash-preview',
  PRO: 'gemini-3-pro-preview',
};

export async function* sendMessageStream(
  message: string,
  history: Message[],
  attachments?: { mimeType: string, data: string }[]
) {
  const model = ai.models.generateContentStream({
    model: MODELS.FAST,
    contents: [
      ...history.map(m => ({
        role: m.role,
        parts: [{ text: m.text }]
      })),
      {
        role: Role.USER,
        parts: [
          ...(attachments || []).map(a => ({
            inlineData: { mimeType: a.mimeType, data: a.data }
          })),
          { text: message }
        ]
      }
    ],
    config: {
      tools: [{ googleSearch: {} }],
      temperature: 0.7,
      topP: 0.95,
      topK: 40,
    }
  });

  // chunk.text is a property, not a method
  for await (const chunk of await model) {
    yield chunk as GenerateContentResponse;
  }
}

export function extractGroundingSources(response: any): { title: string; uri: string }[] {
  const sources: { title: string; uri: string }[] = [];
  const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
  
  if (chunks) {
    chunks.forEach((chunk: any) => {
      // Extracting URLs from groundingChunks as per Google Search grounding rules
      if (chunk.web) {
        sources.push({
          title: chunk.web.title,
          uri: chunk.web.uri
        });
      }
    });
  }
  
  return sources;
}
