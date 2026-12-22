import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { z } from "zod";
import { checkAgentLimit } from "../config/agentRateLimit.js";
import { getModel } from "../utils/model.js";
import { invokeWithUsage } from "../utils/logLLMUsage.js";
import { createPptArtifact } from "../utils/pptArtifact.js";
import { searchTool } from "../utils/tavily.js";

const presentationSchema = z.object({
  title: z.string().trim().min(1).max(120),
  slides: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(120),
        bullets: z
          .array(z.string().trim().min(1).max(320))
          .min(2)
          .max(5)
      })
    )
    .min(2)
    .max(10)
});

const getPresentationContent = (content) => {
  if (typeof content === "string") {
    return content;
  }

  if (Array.isArray(content)) {
    return content
      .map((part) => (typeof part.text === "string" ? part.text : ""))
      .join("");
  }

  throw new Error("The model returned no PowerPoint content.");
};

const parsePresentation = (content) => {
  const text = getPresentationContent(content);
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");

  if (start < 0 || end <= start) {
    throw new Error("The model returned invalid PowerPoint content.");
  }

  return presentationSchema.parse(JSON.parse(text.slice(start, end + 1)));
};

const gatherWebResearch = async (prompt) => {
  if (!searchTool) {
    return { context: "", sources: [] };
  }

  try {
    const searchResults = await searchTool.invoke({ query: prompt });
    const items = Array.isArray(searchResults?.results)
      ? searchResults.results.slice(0, 6)
      : [];

    if (items.length === 0) {
      return { context: "", sources: [] };
    }

    const context = items
      .map(
        (item, i) =>
          `${i + 1}. ${item.title}\n${String(item.content || "").slice(0, 900)}\nSource: ${item.url}`
      )
      .join("\n\n");

    const sources = items
      .filter((item) => item?.title && item?.url)
      .map((item) => `${item.title}: ${item.url}`);

    return { context, sources };
  } catch (error) {
    console.warn("PPT web research failed; continuing without web context:", error.message);
    return { context: "", sources: [] };
  }
};

export const pptAgent = async (state) => {
  await checkAgentLimit(state.userId, "ppt");

  const { context: webContext, sources } = await gatherWebResearch(state.prompt);
  const llm = getModel("chat");

  const researchBlock = webContext
    ? `\nLive Web Research (incorporate accurate facts, figures, trends, and real-world examples from these sources):\n\n${webContext}\n`
    : "";

  const messages = [
    new SystemMessage(
      `You are an executive presentation strategist and researcher.
Create a deeply researched, well-structured, presentation-ready PowerPoint deck.
Return ONLY one valid JSON object with this exact shape:
{"title":"Presentation title","slides":[{"title":"Slide title","bullets":["Heading: Specific, insightful point with facts or examples"]}]}

Quality rules:
- Create 6 to 9 well-paced content slides (unless the user explicitly asks for a specific count, capped at 10).
- Include 3 to 5 strong bullets per slide.
- Format bullets as "Short Heading: clear, specific explanation" so the slide designer automatically bolds headings inside cards.
- Include concrete facts, statistics, architecture details, real-world examples, trade-offs, and actionable takeaways.
- Build a logical narrative flow: Overview/Context -> Core Concepts -> Technical/Practical Deep Dive -> Real-World Examples & Data -> Best Practices/Challenges -> Future Outlook/Key Takeaways${sources.length > 0 ? " -> optionally a brief Key Sources slide" : ""}.
- Do NOT include Markdown fences, commentary, or manual instructions for creating a PowerPoint.`
    ),
    new HumanMessage(`Create an advanced, detailed PowerPoint presentation about:\n${state.prompt}${researchBlock}`)
  ];

  const response = await invokeWithUsage(llm, messages, {
    agent: "ppt",
    userId: state.userId,
    conversationId: state.conversationId
  });
  const presentation = parsePresentation(response.content);
  const artifact = await createPptArtifact(presentation);

  return {
    ...state,
    response: `Your PowerPoint "${presentation.title}" is ready${sources.length > 0 ? " (enriched with live web research)" : ""}. Download it from the artifact panel.`,
    artifacts: [artifact]
  };
};
