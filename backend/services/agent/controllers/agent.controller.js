import redis from "../../../shared/redis/redis.js";
import { graph } from "../graph/supervisor.graph.js";
import { addMessage } from "../utils/memory.js";
import axios from "axios";

const getAttachmentMeta = (file) =>
  file
    ? {
        name: file.originalname,
        type: file.mimetype,
        size: file.size
      }
    : null;

export const chat = async (req, res, next) => {
  try {
    const {prompt, conversationId, agent} = req.body;

    await axios.post(`${process.env.CHAT_SERVICE}/save-message`, {
      conversationId,
      role: "user",
      content: prompt,
      attachment: getAttachmentMeta(req.file)
    });

    const result = await graph.invoke({   // state
      prompt,
      conversationId,
      userId: req.headers["x-user-id"],
      agent,
      file: req.file
    });

    await addMessage(conversationId, "user", prompt);
    await addMessage(conversationId, "assistant", result.response);

    await axios.post(`${process.env.CHAT_SERVICE}/save-message`, {
      conversationId,
      role: "assistant",
      content: result.response,
      images: result.images,
      artifacts: result.artifacts || []
    });

    return res.json({
      success: true,
      answer: result.response,
      images: result.images,
      artifacts: result.artifacts || []
    });

  } catch (error) {
    next(error);
  }
};


const sendEvent = (res, event, data) => {
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
};


export const chatStream = async (req, res) => {
  const { prompt, conversationId, agent } = req.body;
  const userId = req.headers["x-user-id"];

  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no"
  });

  const heartbeat = setInterval(() => {
    res.write(": ping\n\n");
  }, 15000);

  req.on("close", () => {
    clearInterval(heartbeat);
  });

  try {
    await axios.post(`${process.env.CHAT_SERVICE}/save-message`, {
      conversationId,
      role: "user",
      content: prompt,
      attachment: getAttachmentMeta(req.file)
    });

    let finalState = null;
 
    const stream = await graph.stream(
      {
        prompt,
        conversationId,
        userId,
        agent,
        file: req.file,
        streaming: true
      },
      { streamMode: ["custom", "values"] }
    );

    let hasStreamedTokens = false;

    for await (const [mode, chunk] of stream) {
      if (mode === "custom") {
        if (chunk?.type === "token" && chunk.content) {
          hasStreamedTokens = true;
          sendEvent(res, "token", { content: chunk.content });
        }

        continue;
      }

      if (mode !== "values") continue;

      if (chunk.agent) {
        sendEvent(res, "agent", { agent: chunk.agent });
      }

      finalState = chunk;
    }

    const rawAnswer = finalState?.response ?? "";
    const answer = Array.isArray(rawAnswer)
      ? rawAnswer
          .map((part) => (typeof part === "string" ? part : part?.text || ""))
          .join("")
      : String(rawAnswer);

    if (!hasStreamedTokens) {
      const words = answer.split(/(\s+)/).filter((part) => part.length > 0);

      for (const word of words) {
        sendEvent(res, "token", { content: word });
      }
    }

    await addMessage(conversationId, "user", prompt);
    await addMessage(conversationId, "assistant", answer);

    await axios.post(`${process.env.CHAT_SERVICE}/save-message`, {
      conversationId,
      role: "assistant",
      content: answer,
      images: finalState?.images,
      artifacts: finalState?.artifacts || []
    });

    sendEvent(res, "done", {
      answer,
      images: finalState?.images,
      artifacts: finalState?.artifacts || []
    });

  } catch (error) {
    console.error("chatStream failed:", error);

    sendEvent(res, "error", {
      message: error.data?.message || error.message || "Something went wrong."
    });

  } finally {
    clearInterval(heartbeat);
    res.end();
  }
};
