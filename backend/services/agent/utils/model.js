import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { ChatGroq } from "@langchain/groq";
import { ChatDeepSeek } from "@langchain/deepseek";
import dotenv from "dotenv";
dotenv.config();

const deepseekCoding = new ChatDeepSeek({
  apiKey: process.env.DEEPSEEK_API_KEY,
  model: "deepseek-chat",
  temperature: 0,
  maxTokens: 2500
});

const deepseekReasoning = new ChatDeepSeek({
  apiKey: process.env.DEEPSEEK_API_KEY,
  model: "deepseek-reasoner",
  temperature: 0,
  maxTokens: 4000
});

export const gemini = new ChatGoogleGenerativeAI({
  model: "gemini-3.5-flash-lite",
  apiKey: process.env.GOOGLE_API_KEY || "dummy-google-key"
});

const groq = new ChatGroq({
  apiKey: process.env.GROQ_API_KEY || "dummy-groq-key",
  model: "openai/gpt-oss-120b",
  temperature: 0.7,
  maxTokens: 4000,  
  maxRetries: 2
  // other params...
});

export const getModel = (agent) => {
  switch (agent) {
    case "coding":
      return deepseekCoding;

    case "coding-fallback":
      return groq;

    case "reasoning":
      return deepseekReasoning;

    case "vision":
      return gemini;

    case "pdf-rag":
    case "search":
    case "auto":
    case "chat":
      return groq;

    default:
      return groq;
  }
};
