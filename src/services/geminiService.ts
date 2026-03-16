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
        tools: [{ googleSearch: {} }]
      }
    });

    const text = response.text || "The air feels different here. You have arrived.";
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    const urls = chunks?.map((c: any) => c.web).filter(Boolean) || [];

    return { text, urls };
  } catch (error) {
    console.error("Error fetching destination description:", error);
    return { text: "The temporal currents are unstable, but you have reached your destination.", urls: [] };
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

export async function getYearEvents(year: number, timeline: string = 'prime', timeContext?: string) {
  const { geminiApiKey } = await getApiKeys();
  const ai = new GoogleGenAI({ apiKey: geminiApiKey });
  try {
    const formattedYear = year < 0 ? `${Math.abs(year)} BCE` : `${year} AD`;
    const timelineContext = timeline === 'prime' ? "historical" : `alternate reality (${timeline} timeline)`;
    const preciseTime = timeContext ? ` at exactly ${timeContext}` : "";

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `List 5 significant events that occurred in or around the year ${formattedYear}${preciseTime} in the ${timelineContext} timeline. 
      Include 3 historical/social events and 2 celestial events (e.g., eclipses, meteor showers, planetary alignments).
      For each event, provide a title, a brief one-sentence description, the type ('historical' or 'celestial'), and the most accurate year, month (1-12), day (1-31), hour (0-23), minute (0-59), and second (0-59) associated with it. 
      Return as a JSON array of objects.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              description: { type: Type.STRING },
              type: { type: Type.STRING, enum: ["historical", "celestial"] },
              year: { type: Type.INTEGER, description: "The year of the event (negative for BCE)" },
              month: { type: Type.INTEGER },
              day: { type: Type.INTEGER },
              hour: { type: Type.INTEGER },
              minute: { type: Type.INTEGER },
              second: { type: Type.INTEGER }
            },
            required: ["title", "description", "type", "year", "month", "day", "hour", "minute", "second"]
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

export async function generateTechnicalBlueprint(year: number, location: string) {
  const { geminiApiKey } = await getApiKeys();
  const ai = new GoogleGenAI({ apiKey: geminiApiKey });
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Generate a highly detailed, pseudo-scientific technical blueprint for a "Chronos Gate" time machine capable of reaching the year ${year} at ${location}. 
      Include the following sections:
      1. Core Power Requirements (Energy in Petawatts, source like Zero-Point or Antimatter).
      2. Required Exotic Materials (e.g., Chronite, Stabilized Tachyon Filaments).
      3. Temporal Displacement Mechanism (How it works conceptually).
      4. Safety Protocols (Radiation shielding, paradox prevention).
      5. Maintenance Schedule.
      
      Return as a JSON object with keys: power, materials (array), mechanism, safety, maintenance.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            power: { type: Type.STRING },
            materials: { 
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            mechanism: { type: Type.STRING },
            safety: { type: Type.STRING },
            maintenance: { type: Type.STRING }
          },
          required: ["power", "materials", "mechanism", "safety", "maintenance"]
        }
      }
    });

    return JSON.parse(response.text);
  } catch (error) {
    console.error("Error generating blueprint:", error);
    return {
      power: "1.21 Gigawatts (Standard Flux)",
      materials: ["Plutonium-239", "Flux Capacitor", "Stainless Steel Chassis"],
      mechanism: "Temporal displacement via high-speed kinetic acceleration and electromagnetic flux.",
      safety: "Ensure lead-lined shielding and avoid contact with past self.",
      maintenance: "Check flux levels every 30 years or 88 miles."
    };
  }
}
