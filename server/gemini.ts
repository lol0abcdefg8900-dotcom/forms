import { GoogleGenAI, Type } from "@google/genai";

let aiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      console.warn("GEMINI_API_KEY environment variable is not defined. AI DJ will run in fallback/mock mode.");
    }
    aiClient = new GoogleGenAI({
      apiKey: key || "MOCK_KEY",
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

export async function getAIRecommendations(currentQueue: string[], recentHistory: string[], mood?: string): Promise<any> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    // Fallback Mock Recommendations if no key is supplied
    return [
      { title: "Starboy", artist: "The Weeknd", reason: "Based on your love for synth-driven dark pop" },
      { title: "Bad Liar", artist: "Imagine Dragons", reason: "Matches your recent listening tempo" },
      { title: "คิดแต่ไม่ถึง", artist: "Three Man Down", reason: "Highly matched with 4EVE and Thai Indie pop scene" }
    ];
  }

  try {
    const client = getGeminiClient();
    const prompt = `You are a professional Music Curator and AI DJ for a premium Discord Server.
    Current music queue contains: ${JSON.stringify(currentQueue)}.
    Recent history of listened songs: ${JSON.stringify(recentHistory)}.
    User selected mood/vibe filtering: ${mood || "General recommendations"}.
    
    Recommend exactly 3 existing tracks that would perfectly follow up this list. Format the output strictly as a JSON list of objects containing: 'title', 'artist', and 'reason' (a 1-sentence explanation of why it fits the vibe). Make sure the recommendations fit well with standard pop, synthwave, t-pop, and rock listeners.`;

    const response = await client.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              artist: { type: Type.STRING },
              reason: { type: Type.STRING }
            },
            required: ["title", "artist", "reason"]
          }
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text.trim());
    }
  } catch (error) {
    console.error("Error generating Gemini recommendations", error);
  }

  return [
    { title: "As It Was", artist: "Harry Styles", reason: "A high-tempo indie pop track to keep the server energy flowing" },
    { title: "Midnight City", artist: "M83", reason: "An iconic electropop synthscape that transitions beautifully" },
    { title: "ฝนตกไหม", artist: "Three Man Down", reason: "A perfect Thai indie track matching the emotional vocals vibe" }
  ];
}

export async function explainSongLyrics(title: string, artist: string, lyricsSnippet: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return `**AI DJ Insight (MOCK MODE):** "${title}" by ${artist} is an incredible track. This song talks about longing, nostalgia, and navigating deep emotional bonds. In its high-energy beat lies a subtle feeling of loneliness, making it a masterpiece that resonates with listeners late at night.`;
  }

  try {
    const client = getGeminiClient();
    const prompt = `You are an expert music critic and lyrics interpreter.
    Song Title: "${title}" by ${artist}
    Lyrics snippet/full:
    """
    ${lyricsSnippet}
    """
    
    Provide a beautiful, highly engaging, and deep 3-4 sentence analysis or explanation of the song's meaning and its emotional impact in Thai language (since the users are Thai). Use a friendly, poetic and insightful tone, speaking as 'AI DJ Co-Pilot'.`;

    const response = await client.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
    });

    if (response.text) {
      return response.text.trim();
    }
  } catch (error) {
    console.error("Error explaining lyrics via Gemini", error);
  }

  return `ไม่สามารถดึงข้อมูลวิเคราะห์เนื้อเพลงในขณะนี้ได้ แต่เพลง "${title}" ของ ${artist} เป็นเพลงที่มีอิทธิพลต่อความรู้สึกของผู้ฟังอย่างมากในแง่ของจังหวะและเนื้อหาของความรักและการคิดถึง`;
}

export async function generateDJCommentary(songTitle: string, artist: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const funFactComments = [
      `ฮั่นแน่! เพลงถัดไปคือ "${songTitle}" โดย ${artist} วอร์มคอให้พร้อมแล้วมาร้องไปด้วยกันเลยครับ! 🎤`,
      `และนี่คือเพลงคุณภาพที่คุณรอคอย! "${songTitle}" จาก ${artist} สตาร์ทเพลงแล้วจ้า! 🚀`,
      `เตรียมรับแรงกระแทกความฟิน! เพลงถัดไปคือ "${songTitle}" โดย ${artist} ดีเจคัดสรรมาให้คุณโดยเฉพาะ! ✨`
    ];
    return funFactComments[Math.floor(Math.random() * funFactComments.length)];
  }

  try {
    const client = getGeminiClient();
    const prompt = `You are a high-energy, fun, and extremely professional Discord AI Radio DJ.
    The next track starting is "${songTitle}" by artist "${artist}".
    
    Generate a short 1-sentence Thai radio-host introduction for this song (like "ดีเจจัดให้ครับ! เพลงถัดไป..."). Make it sound natural, witty, energetic, and tailored to a gamers/music-lovers Discord server. Keep it under 120 characters, including emojis!`;

    const response = await client.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
    });

    if (response.text) {
      return response.text.trim();
    }
  } catch (error) {
    console.error("Error generating DJ commentary", error);
  }

  return `เพลงถัดไปจัดให้จ้าา! มาฟังเพลง "${songTitle}" โดย ${artist} ไปด้วยกันในเซิร์ฟเวอร์ครับ! 🎉`;
}
