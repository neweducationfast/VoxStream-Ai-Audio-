
import { GoogleGenAI, Modality, Type } from "@google/genai";
import { VoiceName } from "../types";

const API_KEY = process.env.API_KEY || '';

export class GeminiService {
  private ai: GoogleGenAI;

  constructor() {
    this.ai = new GoogleGenAI({ apiKey: API_KEY });
  }

  /**
   * Refines the input text using Gemini 3 Flash to "generate better information"
   */
  async refineText(text: string): Promise<string> {
    try {
      const response = await this.ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Please refine and improve the following text for clarity, professional tone, and engagement. Maintain the original meaning but make it sound "bold" and polished. Return ONLY the refined text.\n\nText: ${text}`,
      });
      return response.text || text;
    } catch (error) {
      console.error("Error refining text:", error);
      return text;
    }
  }

  /**
   * Converts text to speech using the Gemini 2.5 TTS model
   */
  async textToSpeech(text: string, voice: VoiceName = VoiceName.KORE): Promise<string> {
    try {
      const response = await this.ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: voice },
            },
          },
        },
      });

      const audioData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!audioData) {
        throw new Error("No audio data returned from Gemini TTS");
      }
      return audioData;
    } catch (error) {
      console.error("Error generating speech:", error);
      throw error;
    }
  }
}

export const geminiService = new GeminiService();
