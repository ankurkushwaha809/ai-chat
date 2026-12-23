import { useState } from "react";
import AIBanner from "./AiBanner";
import ChatInput from "./ChatInput";
import MessageBubble from "./MessageBubble";
import MessageList from "./MessageList";
import Navbar from "./Navbar";

function ChatArea({ onRequireAuth }) {
  const [banner, setBanner] = useState({
    open: false,
    title: "",
    message: ""
  });
  const [queuedPrompt, setQueuedPrompt] = useState(null);

  const handleRunPrompt = (
    text,
    replaceFromIndex = null,
    overrideFile = null
  ) => {
    const trimmed = String(text || "").trim();
    if (!trimmed) return;
    setQueuedPrompt({
      text: trimmed,
      replaceFromIndex,
      file: overrideFile,
      id: Date.now()
    });
  };

  return (
    <div className="flex-1 flex flex-col min-w-0">
      <Navbar onRequireAuth={onRequireAuth} />
      <MessageList onRunPrompt={handleRunPrompt} />

      <AIBanner
        open={banner.open}
        title={banner.title}
        message={banner.message}
        onClose={() =>
          setBanner({
            ...banner,
            open: false
          })
        }
      />

      <ChatInput
        setBanner={setBanner}
        queuedPrompt={queuedPrompt}
        onQueuedPromptHandled={() => setQueuedPrompt(null)}
        onRequireAuth={onRequireAuth}
      />
    </div>
  );
}

export default ChatArea;
