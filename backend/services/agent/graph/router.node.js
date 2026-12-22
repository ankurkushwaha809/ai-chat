import { getMemory } from "../utils/memory.js";

const isCurrentDateTimeRequest = (prompt) => {
  const normalizedPrompt = String(prompt || "").toLowerCase();
  const asksForCurrentDateTime =
    /\b(?:current|today'?s)\s+(?:date|time)\b|\b(?:date|time)\s+(?:today|right now)\b/.test(
      normalizedPrompt
    );
  const asksAboutCodeOrData =
    /\b(?:sql|database|spreadsheet|excel|formula|code|function|query)\b/.test(
      normalizedPrompt
    );

  return asksForCurrentDateTime && !asksAboutCodeOrData;
};

const getAutoAgent = (prompt) => {
  const normalizedPrompt = String(prompt || "").toLowerCase();
  const asksToCreate =
    /\b(?:create|build|make|develop|implement|generate|write|debug|fix|refactor|how to|how do i)\b/.test(
      normalizedPrompt
    );
  const asksForPresentation =
    /\b(?:presentation|powerpoint|pptx?|slides?)\b/.test(normalizedPrompt);

  if (asksToCreate && asksForPresentation) {
    return "ppt";
  }

  const asksForSoftware =
    /\b(?:app|application|website|project|task manager|dashboard|api|mern|mean|react|next\.?js|node\.?js|express|python|sql|database|query|function|algorithm|component|script)\b/.test(
      normalizedPrompt
    );

  if (asksToCreate && asksForSoftware) {
    return "coding";
  }

  if (
    /\b(?:search|latest|news|headlines|breaking|current events|recent developments|real[- ]time|browse the web|look up|trending|weather|temperature|forecast|humidity|aqi|air quality|rain|climate today|stock price|share price|crypto price|bitcoin price|exchange rate|live score|match score|who won|release date|upcoming|price of|cost of|right now|currently)\b/.test(
      normalizedPrompt
    ) ||
    /\b(?:today'?s|current|live)\s+(?:weather|temperature|temp|forecast|news|score|price|rate|status|update|updates|aqi)\b/.test(
      normalizedPrompt
    )
  ) {
    return "search";
  }

  if (
    /\b(?:complex reasoning|think deeply|analy[sz]e|compare|evaluate trade-?offs|reason through|proof)\b/.test(
      normalizedPrompt
    )
  ) {
    return "reasoning";
  }

  return "chat";
};

const isCodingContinuation = async (state) => {
  const isShortConfirmation =
    /^(?:yes|yeah|yep|sure|continue|next|proceed|go ahead|do it)(?:[,\s]+(?:please|continue|next|proceed|go ahead|with the next step|to the next step|that's fine))*[.! ]*$/i.test(
      String(state.prompt || "").trim()
    );

  if (!isShortConfirmation || !state.conversationId) {
    return false;
  }

  const history = await getMemory(state.conversationId);
  const previousMessages =
    history.at(-1)?.role === "user" &&
    history.at(-1)?.content === state.prompt
      ? history.slice(0, -1)
      : history;
  const lastAssistantMessage = [...previousMessages]
    .reverse()
    .find((message) => message.role === "assistant");

  return /NEXT_STEP:|would you like to continue|shall i continue/i.test(
    String(lastAssistantMessage?.content || "")
  );
};

export const routerNode = async (state) => {
  if (state.agent && state.agent !== "auto") {
    if (state.agent === "pdf" && state.file?.mimetype === "application/pdf") {
      return {
        ...state,
        agent: "pdf_rag"
      };
    }

    return {
      ...state,
      agent: state.agent
    };
  }

  if (state.file) {
    if (state.file.mimetype.startsWith("image/")) {
      return {
        ...state,
        agent: "vision"
      };
    }
  }

  if (state.file) {
    if (state.file.mimetype === "application/pdf") {
      return {
        ...state,
        agent: "pdf_rag"
      };
    }
  }

  if (isCurrentDateTimeRequest(state.prompt)) {
    return {
      ...state,
      model: "auto",
      agent: "chat"
    };
  }

  if (await isCodingContinuation(state)) {
    return {
      ...state,
      model: "auto",
      agent: "coding"
    };
  }

  return {
    ...state,
    model: "auto",
    agent: getAutoAgent(state.prompt)
  };
};
