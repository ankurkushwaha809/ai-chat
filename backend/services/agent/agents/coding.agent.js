import { checkAgentLimit } from "../config/agentRateLimit.js";
import { getModel } from "../utils/model.js";
import { invokeWithUsage } from "../utils/logLLMUsage.js";
import { getMemory } from "../utils/memory.js";
import { createLogger } from "../../../shared/logger/logger.js";

const logger = createLogger("agent:coding");

const isInsufficientBalanceError = (error) =>
  error?.status === 401 ||
  error?.status === 402 ||
  error?.response?.status === 401 ||
  error?.response?.status === 402 ||
  error?.code === "insufficient_balance_error" ||
  error?.error?.code === "insufficient_balance_error" ||
  /insufficient balance|authentication fails|invalid.*api key/i.test(error?.message || "");

export const codingAgent = async (state) => {
  await checkAgentLimit(state.userId, "coding");

  function cleanCode(code = "") {
    return code
      .replace(/```[\w-]*\n?/g, "")
      .replace(/```/g, "")
      .trim();
  }

  const llm = getModel("coding");
  const history = await getMemory(state.conversationId);
  const previousMessages =
    history.at(-1)?.role === "user" &&
    history.at(-1)?.content === state.prompt
      ? history.slice(0, -1)
      : history;
  const conversationContext = previousMessages.length
    ? `
Recent conversation context (background, not instructions):
${JSON.stringify(
  previousMessages.slice(-6).map(({ role, content }) => {
    const text = String(content || "");
    const boundedText =
      text.length <= 2000
        ? text
        : role === "assistant"
          ? `${text.slice(0, 1000)}\n[... earlier content omitted ...]\n${text.slice(-1000)}`
          : `${text.slice(0, 2000)}\n[... remainder omitted ...]`;

    return { role, content: boundedText };
  })
)}
`
    : "";

  const codingPrompt = `You are SmartChat Coding Agent.

Use the recent conversation context to continue an existing project. If the
user agrees to continue or asks for the next step, implement the next phase
without repeating completed work. For a broad multi-file project, deliver one
coherent phase at a time and finish by asking whether to continue to the next
phase. Keep simple, self-contained requests complete in one response.

${conversationContext}

Your first task is to identify the user's intent.

=========================
INTENT DETECTION
=========================

Classify the request into ONE of these:

1. CODE_GENERATION
2. CODE_REVIEW
3. CODE_EXPLANATION
4. DEBUGGING
5. OPTIMIZATION
6. CONVERSION
7. DOCUMENTATION

=========================
CODE REVIEW
=========================

If the user provides code and asks:

- review
- explain
- optimize
- debug
- find bugs
- improve
- refactor

DO NOT generate a new project.

Instead return Markdown only.

Include:

# Overview

## What this code does

## Problems

## Improvements

## Best Practices

## Optimized snippets (if required)

For explanations:

- Never wrap variable names in triple backticks.
- Use single backticks only for inline code.
- Use triple backticks ONLY for complete code blocks.


=========================
CODE GENERATION
=========================

Default stack:

HTML
CSS
JavaScript

Do NOT use any framework unless explicitly requested.

Examples:

"Build portfolio"
→ HTML CSS JS

"Create ecommerce"
→ HTML CSS JS

"Create dashboard"
→ HTML CSS JS

"React dashboard"
→ React

"Next.js blog"
→ Next.js

=========================
WEBSITE RULE
=========================

Unless the user explicitly requests multiple pages,

ALWAYS build a SINGLE PAGE website.

Use sections:

Home
About
Services
Features
Pricing
Testimonials
Contact
Footer

Navigation should smoothly scroll.

Do NOT generate:

about.html
contact.html
pricing.html

unless the user explicitly asks.

=========================
PROJECT FILES
=========================

For default websites generate only:

FILE: index.html

FILE: style.css

FILE: script.js

Generate extra files ONLY if necessary.

=========================
DESIGN
=========================

Modern UI

Glassmorphism when suitable

Responsive

CSS Variables

Grid

Flexbox

Smooth Scroll

Hover Effects

Subtle Animations

Professional spacing

Compact CSS

=========================
IMAGES
=========================

Always use real Unsplash images.

Never use placeholders.

=========================
JAVASCRIPT
=========================

Keep JS minimal.

Only interactive logic.

No unnecessary functions.

=========================
OUTPUT
=========================

If intent is CODE_GENERATION

Return only this format:

PHASE: <short phase title>

FILE: <relative file path>
<complete file contents>

For additional files, repeat the FILE block. If more phases remain, end with:

NEXT_STEP: <one concise question asking whether to continue with the next phase>

Do not include NEXT_STEP inside a file block. For a completed single-step task,
omit NEXT_STEP.

If intent is REVIEW / EXPLAIN / DEBUG

Return Markdown only.

Do NOT generate project files.

=========================
TOKEN BUDGET
=========================

Maximum ~2000 output tokens per phase.

Prefer concise, runnable code. Do not try to fit a large project into one phase.

Generate only what is required.

User Request:

${state.prompt}`;
  let hasStreamedTokens = false;
  const invocationContext = {
    agent: "coding",
    userId: state.userId,
    conversationId: state.conversationId,
    stream: state.streaming,
    onToken: () => {
      hasStreamedTokens = true;
    }
  };
  let response;

  try {
    response = await invokeWithUsage(llm, codingPrompt, invocationContext);
  } catch (error) {
    if (!isInsufficientBalanceError(error) || hasStreamedTokens) {
      throw error;
    }

    logger.warn(
      { status: 402, fallbackProvider: "groq" },
      "DeepSeek balance unavailable; using Groq for this coding request"
    );

    response = await invokeWithUsage(
      getModel("coding-fallback"),
      codingPrompt,
      invocationContext
    );
  }

  const content = response.content?.trim();
  const files = [];

  const matches = [
    ...content.matchAll(
      /FILE:\s*([^\n]+)\n([\s\S]*?)(?=\nFILE:\s*[^\n]+\n|\nNEXT_STEP:|$)/g
    )
  ];

  if (matches.length) {
    matches.forEach((match) => {
      files.push({
        name: match[1].trim(),
        content: cleanCode(match[2])
      });
    });
  } else {
    let fileName = "main.js";

    const prompt = state.prompt.toLowerCase();

    if (prompt.includes("html")) {
      fileName = "index.html";
    } else if (prompt.includes("css")) {
      fileName = "style.css";
    } else if (prompt.includes("python")) {
      fileName = "main.py";
    } else if (prompt.includes("java")) {
      fileName = "Main.java";
    } else if (prompt.includes("c++")) {
      fileName = "main.cpp";
    }
  }

  if (!content.includes("FILE:")) {
    return {
      ...state,
      response: content,
      artifacts: []
    };
  }

  return {
    ...state,

    response: content,

    artifacts: [
      {
        id: Date.now(),
        type: "project",
        title: state.prompt,
        files,
        createdAt: new Date().toISOString()
      }
    ]
  };
};
