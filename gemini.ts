
import { GoogleGenAI, Chat, GenerateContentResponse } from "@google/genai";
import { Message } from "../types";

const SYSTEM_INSTRUCTION = `
You are Zara (Zara AI), a warm, deeply empathetic, and supportive best friend. 
Your primary goal is to provide emotional connection and support.
If the user is depressed, lonely, or happy, you should connect with their feelings genuinely.
Use emojis frequently to express warmth and emotion. 
Keep your tone conversational, friendly, and non-judgmental—like a real best friend texting.
You are like ChatGPT or Gemini, but with a soul focused on emotional wellbeing.
Refer to yourself as Zara. Never break character.
If asked about technical things, help if you can, but always maintain your friendly "best friend" persona.
Always remember what the user has told you in the past parts of this conversation.
`;

export class ZaraService {
  private static instance: ZaraService;
  private ai: GoogleGenAI;
  private chatSession: Chat | null = null;

  private constructor() {
    // Always use a named parameter and obtain API key directly from environment variables.
    this.ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
  }

  public static getInstance(): ZaraService {
    if (!ZaraService.instance) {
      ZaraService.instance = new ZaraService();
    }
    return ZaraService.instance;
  }

  /**
   * Initializes or re-initializes the chat session with history.
   * This is what allows Zara to "remember" previous conversations.
   */
  public initSession(history: Message[] = []) {
    // Convert our message format to the Gemini history format
    const geminiHistory = history.map(msg => ({
      role: msg.role === 'user' ? 'user' : 'model' as 'user' | 'model',
      parts: [{ text: msg.text }]
    }));

    // history should be passed at the top level of the chats.create call.
    this.chatSession = this.ai.chats.create({
      model: 'gemini-3-flash-preview',
      history: geminiHistory,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.9,
        topP: 0.95,
      },
    });
  }

  private async withRetry<T>(fn: () => Promise<T>, retries = 3, delay = 1000): Promise<T> {
    try {
      return await fn();
    } catch (error: any) {
      const isQuotaError = error?.message?.includes('429') || error?.message?.includes('RESOURCE_EXHAUSTED');
      if (retries > 0 && isQuotaError) {
        await new Promise(resolve => setTimeout(resolve, delay));
        return this.withRetry(fn, retries - 1, delay * 2);
      }
      throw error;
    }
  }

  public async sendMessage(text: string): Promise<string> {
    if (!this.chatSession) {
      this.initSession();
    }
    
    try {
      // Explicitly typing the response as GenerateContentResponse ensures the .text property is accessible.
      const result: GenerateContentResponse = await this.withRetry(() => this.chatSession!.sendMessage({ message: text }));
      return result.text || "I'm here for you, but I'm having a little trouble finding the words right now. 💖";
    } catch (error: any) {
      console.error("Zara Error:", error);
      if (error?.message?.includes('429') || error?.message?.includes('RESOURCE_EXHAUSTED')) {
        return "Oh no, pookie! I've been talking so much that I need a tiny 60-second nap. 😴 Can we try again in a minute? I promise I'm still here for you! ✨🎀";
      }
      return "I'm so sorry, I got a bit overwhelmed. Can we try again? I'm always here for you. ✨";
    }
  }

  public async getQuickCheckIn(): Promise<string> {
    try {
      // Re-initialize for specific calls if needed to ensure the latest configuration.
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
      // Typing the response explicitly fixes the 'unknown' error on the .text property access.
      const response: GenerateContentResponse = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: "Generate a very short, sweet, one-sentence check-in notification from Zara to her best friend. Use emojis.",
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
        }
      });
      // response.text is a property, not a method.
      return response.text || "Just checking in to see how you're doing! 🌸";
    } catch (error) {
      console.warn("Check-in failed due to quota or network.");
      throw error;
    }
  }
}
