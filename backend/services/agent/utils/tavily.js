import { TavilySearch } from "@langchain/tavily";

export const searchTool = process.env.TAVILY_API_KEY
  ? new TavilySearch({
      apiKey: process.env.TAVILY_API_KEY,
      maxResults: 5,
      topic: "general",
      includeImages: true
    })
  : null;
