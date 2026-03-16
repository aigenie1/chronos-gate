import { GoogleGenAI, Type } from "@google/genai";

async function getApiKeys() {
  try {
    const response = await fetch('/api/config');
    if (response.ok) {
      const data = await response.json();
      console.log(`GeminiService: Fetched config. API_KEY: ${!!data.apiKey}, GEMINI_API_KEY: ${!!data.geminiApiKey}`);
      return {
        apiKey: data.apiKey || "",
        geminiApiKey: data.geminiApiKey || ""
      };
    }
  } catch (e) {
    console.warn("Failed to fetch dynamic config, falling back to process.env", e);
  }
  return {
    apiKey: process.env.API_KEY || "",
    geminiApiKey: process.env.GEMINI_API_KEY || ""
  };
}

export async function getDestinationDescription(year: number, lat?: number, lng?: number, spaceLocation?: string, timeline: string = 'prime', specificEvent?: string) {
  const { geminiApiKey } = await getApiKeys();
  const ai = new GoogleGenAI({ apiKey: geminiApiKey });
  try {
    const formattedYear = year < 0 ? `${Math.abs(year)} BCE` : `${year} AD`;
    let locationContext = "";
    if (spaceLocation) {
      locationContext = `at ${spaceLocation}`;
    } else if (lat !== undefined && lng !== undefined) {
      locationContext = `at coordinates ${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    } else {
      locationContext = "at this location";
    }

    const timelineContext = timeline === 'prime' ? "" : ` in an alternate reality where ${timeline === 'alternate' ? 'history took a different path' : timeline === 'multiverse' ? 'the laws of physics or biology are fundamentally different' : 'a portal to another dimension has opened'}`;
    const eventContext = specificEvent ? ` specifically during the event: "${specificEvent}"` : "";

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Describe the atmosphere and a specific scene of arriving in the year ${formattedYear} ${locationContext}${timelineContext}${eventContext}. Keep it evocative, sensory, and brief (max 3 sentences). Focus on what a time traveler would immediately notice about the environment and surroundings at this specific spot in the cosmos.`,
      config: {
        temperature: 0.8,
        topP: 0.95,
      }
    });
    return response.text || "The air feels different here. You have arrived.";
  } catch (error) {
    console.error("Error fetching destination description:", error);
    return "The temporal currents are unstable, but you have reached your destination.";
  }
}

export async function generateDestinationPreview(year: number, lat?: number, lng?: number, spaceLocation?: string, timeline: string = 'prime', specificEvent?: string) {
  const { geminiApiKey } = await getApiKeys();
  // Use the standard Gemini key for image generation as it's more likely to be valid for this model
  const ai = new GoogleGenAI({ apiKey: geminiApiKey });
  try {
    const formattedYear = year < 0 ? `${Math.abs(year)} BCE` : `${year} AD`;
    let locationContext = "";
    if (spaceLocation) {
      locationContext = `at ${spaceLocation}`;
    } else if (lat !== undefined && lng !== undefined) {
      locationContext = `at coordinates ${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    }
      
    const timelineContext = timeline === 'prime' ? "" : ` in an alternate reality (${timeline} timeline)`;
    const eventContext = specificEvent ? ` during the event: "${specificEvent}"` : "";
    const prompt = `A cinematic, high-quality static concept art image of ${locationContext} in the year ${formattedYear}${timelineContext}${eventContext}. Show a wide-angle view of the environment, celestial bodies, or architecture. Artistic, evocative, detailed.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-image",
      contents: [{ text: prompt }],
      config: {
        imageConfig: {
          aspectRatio: "16:9",
        }
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    return null;
  } catch (error) {
    console.error("Error generating preview image:", error);
    return null;
  }
}

export async function generateEraExperience(year: number, lat?: number, lng?: number, spaceLocation?: string, timeline: string = 'prime', specificEvent?: string) {
  const { geminiApiKey } = await getApiKeys();
  const ai = new GoogleGenAI({ apiKey: geminiApiKey });
  try {
    const formattedYear = year < 0 ? `${Math.abs(year)} BCE` : `${year} AD`;
    let locationContext = "";
    if (spaceLocation) {
      locationContext = `at ${spaceLocation}`;
    } else if (lat !== undefined && lng !== undefined) {
      locationContext = `at coordinates ${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    } else {
      locationContext = "at this location";
    }

    const timelineContext = timeline === 'prime' ? "" : ` in an alternate reality (${timeline} timeline)`;
    const eventContext = specificEvent ? ` specifically during the event: "${specificEvent}"` : "";

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `You are a temporal immersion assistant. For the year ${formattedYear} ${locationContext}${timelineContext}${eventContext}, generate a detailed sensory experience log. 
      Provide exactly 4 points:
      1. Visuals: What are the dominant colors, celestial bodies, or structures?
      2. Auditory: What are the characteristic sounds (or lack thereof) of this environment?
      3. Olfactory: What does the atmosphere (or recycled air) smell like here?
      4. Social: A brief observation of the inhabitants, lifeforms, or absence thereof.
      
      Keep each point to one punchy sentence. Return as a JSON object with keys: sights, sounds, smells, social.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            sights: { type: Type.STRING },
            sounds: { type: Type.STRING },
            smells: { type: Type.STRING },
            social: { type: Type.STRING },
          },
          required: ["sights", "sounds", "smells", "social"]
        }
      }
    });

    return JSON.parse(response.text);
  } catch (error) {
    console.error("Error generating era experience:", error);
    return {
      sights: "Hazy horizons and shifting shadows.",
      sounds: "The low hum of the temporal rift.",
      smells: "Ozone and ancient dust.",
      social: "A sense of being watched by history itself."
    };
  }
}

export async function generateDestinationVideo(year: number, lat?: number, lng?: number, spaceLocation?: string, timeline: string = 'prime', specificEvent?: string) {
  const { apiKey, geminiApiKey } = await getApiKeys();
  
  // CRITICAL: Veo models REQUIRE a paid API key (process.env.API_KEY).
  if (!apiKey) {
    console.warn("No paid API key found for video generation. Prompting user selection.");
    throw new Error("AUTH_ERROR_403");
  }

  const ai = new GoogleGenAI({ apiKey: apiKey });
  
  try {
    const formattedYear = year < 0 ? `${Math.abs(year)} BCE` : `${year} AD`;
    let locationContext = "";
    if (spaceLocation) {
      locationContext = `at ${spaceLocation}`;
    } else if (lat !== undefined && lng !== undefined) {
      locationContext = `at coordinates ${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    }
      
    const timelineContext = timeline === 'prime' ? "" : ` in an alternate reality (${timeline} timeline)`;
    const eventContext = specificEvent ? ` during the event: "${specificEvent}"` : "";
    const prompt = `A cinematic, high-quality video showing a panoramic view of ${locationContext} in the year ${formattedYear}${timelineContext}${eventContext}. Focus on the unique environment, celestial bodies, and atmosphere of this era. Cinematic lighting, detailed textures.`;

    let operation = await ai.models.generateVideos({
      model: 'veo-3.1-fast-generate-preview',
      prompt: prompt,
      config: {
        numberOfVideos: 1,
        resolution: '720p',
        aspectRatio: '16:9'
      }
    });

    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 5000));
      operation = await ai.operations.getVideosOperation({ operation: operation });
    }

    const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!downloadLink) return null;

    const response = await fetch(downloadLink, {
      method: 'GET',
      headers: {
        'x-goog-api-key': apiKey,
      },
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error("Video download failed:", errorText);
      return null;
    }
    
    const blob = await response.blob();
    return URL.createObjectURL(blob);
  } catch (error: any) {
    console.error("Error generating video:", error);
    if (error?.message?.includes("PERMISSION_DENIED") || error?.message?.includes("403")) {
      throw new Error("AUTH_ERROR_403");
    }
    return null;
  }
}

export async function getYearEvents(year: number, timeline: string = 'prime') {
  const { geminiApiKey } = await getApiKeys();
  const ai = new GoogleGenAI({ apiKey: geminiApiKey });
  try {
    const formattedYear = year < 0 ? `${Math.abs(year)} BCE` : `${year} AD`;
    const timelineContext = timeline === 'prime' ? "historical" : `alternate reality (${timeline} timeline)`;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `List 3 significant ${timelineContext} events that occurred in or around the year ${formattedYear}. For each event, provide a title and a brief one-sentence description. Return as a JSON array of objects with keys: title, description.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              description: { type: Type.STRING }
            },
            required: ["title", "description"]
          }
        }
      }
    });

    return JSON.parse(response.text);
  } catch (error) {
    console.error("Error fetching year events:", error);
    return [
      { title: "Temporal Flux Detected", description: "Significant variations in the time-stream have obscured specific historical records." },
      { title: "Era Transition", description: "The world is undergoing a major shift in culture and technology." },
      { title: "Local Phenomenon", description: "Atmospheric conditions are peaking, creating unique visual displays." }
    ];
  }
}

export async function resolveLocationToCoords(locationName: string) {
  const { geminiApiKey } = await getApiKeys();
  const ai = new GoogleGenAI({ apiKey: geminiApiKey });
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Resolve the following location name to its approximate latitude and longitude: "${locationName}". Return as a JSON object with keys: lat, lng. If the location is fictional or unknown, return the coordinates for a significant historical site related to the query or default to 0, 0.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            lat: { type: Type.NUMBER },
            lng: { type: Type.NUMBER }
          },
          required: ["lat", "lng"]
        }
      }
    });

    return JSON.parse(response.text) as { lat: number; lng: number };
  } catch (error) {
    console.error("Error resolving location:", error);
    return null;
  }
}
