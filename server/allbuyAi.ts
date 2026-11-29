import { GoogleGenAI, Type, type GenerateContentResponse } from '@google/genai';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export interface CatalogSummary {
  id: number;
  title: string;
  brand: string;
  category: string;
  lowestPrice: number;
  cheapestStore: string;
  mrp: number;
}

export async function identifyProductFromImage(input: {
  base64Data: string;
  mimeType: string;
  language: 'en' | 'hi';
}): Promise<{
  productName: string;
  brand: string;
  category: string;
  searchQuery: string;
  summary: string;
}> {
  const ai = getAiClient();
  const langRule =
    input.language === 'hi'
      ? 'Provide summary in clear Hindi (Devanagari), keeping brand and product model names accurate in English.'
      : 'Provide summary in concise plain English.';

  const response: GenerateContentResponse = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: input.mimeType,
            data: input.base64Data,
          },
        },
        {
          text: `Identify the exact consumer product shown in this photo so a shopper can search and compare its price across Amazon, Flipkart, Myntra, Ajio, Meesho, Croma, Reliance Digital, and Tata CLiQ. ${langRule}`,
        },
      ],
    },
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          productName: { type: Type.STRING },
          brand: { type: Type.STRING },
          category: { type: Type.STRING },
          searchQuery: {
            type: Type.STRING,
            description: 'Short 2-5 word product search keyword for e-commerce stores.',
          },
          summary: { type: Type.STRING },
        },
        required: ['productName', 'brand', 'category', 'searchQuery', 'summary'],
      },
    },
  });

  const text = (response.text || '{}')
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  return JSON.parse(text);
}

export async function runUniversalWebSearch(input: {
  query: string;
  language: 'en' | 'hi';
  activeStores: string[];
}): Promise<{
  summary: string;
  groundedSources: Array<{ title: string; uri: string }>;
}> {
  const ai = getAiClient();
  const storeList = input.activeStores.join(', ');
  const langPrompt =
    input.language === 'hi'
      ? 'Respond in simple, easy-to-read Hindi suitable for beginners and senior citizens.'
      : 'Respond in clear, simple English.';

  const response: GenerateContentResponse = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Shopper is searching for: "${input.query}" in India across ${storeList}.
Find real currently available product options, typical real market price ranges in INR (₹), key highlights to check before buying, and warn if unusually low prices look risky. Never invent fake URLs or fake exact discounts. ${langPrompt}`,
    config: {
      tools: [{ googleSearch: {} }],
    },
  });

  const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
  const groundedSources: Array<{ title: string; uri: string }> = [];
  for (const ch of chunks) {
    if (ch.web?.uri && /^https?:\/\//i.test(ch.web.uri)) {
      groundedSources.push({
        title: ch.web.title || new URL(ch.web.uri).hostname,
        uri: ch.web.uri,
      });
    }
  }

  return {
    summary: response.text || 'Search complete.',
    groundedSources: groundedSources.slice(0, 6),
  };
}

export async function runAllbuyAssistant(input: {
  query: string;
  mode: 'assistant' | 'compare' | 'safety' | 'support';
  language: 'en' | 'hi';
  catalog: CatalogSummary[];
  history?: Array<{ role: 'user' | 'model'; content: string }>;
}): Promise<{
  reply: string;
  recommendedProductIds: number[];
  safetyVerdict: string;
  suggestedFollowUps: string[];
}> {
  const ai = getAiClient();

  const catalogLines = input.catalog
    .map(
      (c) =>
        `ID:${c.id} | ${c.title} (${c.brand}) | ${c.category} | Best Price:₹${c.lowestPrice} on ${c.cheapestStore} (MRP ₹${c.mrp})`
    )
    .join('\n');

  const historyLines = (input.history || [])
    .slice(-6)
    .map((m) => `${m.role === 'user' ? 'User' : 'ALLBUY'}: ${m.content.slice(0, 350)}`)
    .join('\n');

  const modePrompt =
    input.mode === 'compare'
      ? 'Compare 2 or more products clearly across price, key specs in plain words, pros/cons, and value for money.'
      : input.mode === 'safety'
        ? 'Evaluate offer trustworthiness, seller authenticity signs, realistic market pricing, and warn shoppers against suspicious too-good-to-be-true scams or counterfeit sellers.'
        : input.mode === 'support'
          ? 'Answer customer care, order tracking, price drop alert, affiliate transparency, and accessibility questions kindly.'
          : 'Act as ALLBUY AI Shopping Assistant: recommend best-value items within budget, explain specs simply for beginners and seniors, and cite only verified catalog IDs.';

  const langPrompt =
    input.language === 'hi'
      ? 'Always write reply, safetyVerdict, and suggestedFollowUps in simple natural Hindi (Devanagari).'
      : 'Write clearly in plain, friendly English.';

  const response: GenerateContentResponse = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `AUTHORIZED ALLBUY CATALOG:\n${catalogLines}\n\n${historyLines ? `CHAT HISTORY:\n${historyLines}\n\n` : ''}USER REQUEST: ${input.query}`,
    config: {
      systemInstruction: `${modePrompt} ${langPrompt} Only cite product IDs that exist in AUTHORIZED ALLBUY CATALOG. Never invent fake prices or ratings.`,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          reply: { type: Type.STRING },
          recommendedProductIds: {
            type: Type.ARRAY,
            items: { type: Type.INTEGER },
            description: 'Up to 3 matching product IDs from the catalog.',
          },
          safetyVerdict: {
            type: Type.STRING,
            description: 'Short trust tip or seller safety check note.',
          },
          suggestedFollowUps: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Up to 2 short helpful follow-up questions.',
          },
        },
        required: ['reply', 'recommendedProductIds', 'safetyVerdict', 'suggestedFollowUps'],
      },
    },
  });

  const text = (response.text || '{}')
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  return JSON.parse(text);
}
