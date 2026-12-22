import MessageBubble from "./MessageBubble";
import { useDispatch, useSelector } from "react-redux";
import { getMessages } from "../features/message.api";
import { getAttachmentFile } from "../utils/attachmentCache";
import { setArtifacts, setMessages } from "../redux/message.slice";
import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { Code2, FileText, Globe, Mic, Presentation } from "lucide-react";

function NeuralPulse() {
  return (
    <div className="relative w-9 h-9 flex items-center justify-center shrink-0">
      {[0, 0.45, 0.9].map((delay, i) => (
          <motion.span
            key={i}
            className="absolute inset-0 rounded-full border border-indigo-400/40"
            initial={{ scale: 0.3, opacity: 0.6 }}
            animate={{ scale: 1.7, opacity: 0 }}
            transition={{
              duration: 1.8,
              repeat: Infinity,
              delay,
              ease: "easeOut"
            }}
          />
      ))}
      <motion.span
        className="w-2.5 h-2.5 rounded-full bg-gradient-to-br from-indigo-500 to-violet-500"
        style={{ boxShadow: "0 0 12px rgba(99,102,241,0.45)" }}
        animate={{ scale: [1, 1.25, 1] }}
        transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
      />
    </div>
  );
}

const THINKING_LABELS = ["Thinking", "Analyzing", "Reasoning", "Generating"];

function GeneratingIndicator() {
  const [labelIndex, setLabelIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setLabelIndex((prev) => (prev + 1) % THINKING_LABELS.length);
    }, 1800);
    return () => clearInterval(interval);
  }, []);

  const label = THINKING_LABELS[labelIndex];

  return (
    <div className="flex items-center gap-3 max-w-[72%] py-1">
      <NeuralPulse />
      <div className="flex overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={label}
            className="flex"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
          >
            {label.split("").map((ch, i) => (
              <motion.span
                key={i}
                className="text-[13px] font-medium tracking-wide text-slate-500"
                animate={{ opacity: [0.3, 1, 0.3] }}
                transition={{
                  duration: 1.4,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: i * 0.07
                }}
              >
                {ch}
              </motion.span>
            ))}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}


const MAX_REGENERATIONS = 5;
const REGEN_STORAGE_KEY = "cortex_regen_counts";

const loadRegenCounts = () => {
  try {
    return JSON.parse(localStorage.getItem(REGEN_STORAGE_KEY) || "{}");
  } catch {
    return {};
  }
};

export default function MessageList({ onRunPrompt }) {
  const bottomRef = useRef(null);
  const { messages, isLoading } = useSelector((state) => state.message);
  const { selectedConversation } = useSelector((state) => state.conversation);
  const dispatch = useDispatch();
  const [regenCounts, setRegenCounts] = useState(loadRegenCounts);
  const isWaitingForFirstToken =
    isLoading && !messages[messages.length - 1]?.content;
  const currentConvId = selectedConversation?._id;

  const getRegenKey = (userIndex) => `${currentConvId}:${userIndex}`;

  const handleRegenerate = (prompt, replaceFromIndex, attachment) => {
    if (!currentConvId || isLoading) return;
    const regenKey = getRegenKey(replaceFromIndex);
    const usedCount = regenCounts[regenKey] || 0;
    if (usedCount >= MAX_REGENERATIONS) return;

    const cachedFile = attachment
      ? getAttachmentFile(currentConvId, replaceFromIndex)
      : null;
    if (attachment && !cachedFile) return;

    const nextCounts = {
      ...regenCounts,
      [regenKey]: usedCount + 1
    };
    setRegenCounts(nextCounts);
    try {
      localStorage.setItem(REGEN_STORAGE_KEY, JSON.stringify(nextCounts));
    } catch {
      // Ignore storage quota errors
    }
    onRunPrompt?.(prompt, replaceFromIndex, cachedFile);
  };

  useEffect(() => {
    requestAnimationFrame(() => {
      bottomRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "end"
      });
    });
  }, [messages.length, isLoading]);
  
  useEffect(() => {
    if (!selectedConversation?._id || selectedConversation.title === "New Chat") return;
    const get = async () => {
      const data = await getMessages(selectedConversation._id);
      dispatch(setMessages(data));
      const latestArtifactMessage = [...data]
        .reverse()
        .find((msg) => msg.artifacts && msg.artifacts.length > 0);

      if (latestArtifactMessage) {
        dispatch(setArtifacts(latestArtifactMessage.artifacts));
      }
    };
    get();
  }, [selectedConversation?._id]);

  return (
    <div className="flex-1 overflow-y-auto px-4 md:px-6 py-6 space-y-5 bg-white [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {messages.length === 0 && !isLoading ? (
        <div className="h-full flex flex-col items-center justify-center gap-5 text-center px-4">
          <div className="flex flex-col items-center gap-2.5">
            {/* Floating animated SmartChat icon with soft pulse ring */}
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.45, ease: "easeOut" }}
              className="relative mb-2 flex items-center justify-center"
            >
              <motion.span
                aria-hidden="true"
                className="absolute h-20 w-20 rounded-3xl bg-indigo-500/15"
                animate={{ scale: [1, 1.28, 1], opacity: [0.65, 0, 0.65] }}
                transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
              />
              <motion.img
                src="/smartchat-logo.jpg"
                alt="SmartChat"
                animate={{ y: [0, -6, 0] }}
                transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
                className="relative h-16 w-16 rounded-2xl object-cover shadow-lg shadow-indigo-500/25 border border-slate-200"
              />
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.08, ease: "easeOut" }}
              className="text-[28px] font-bold bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-600 bg-clip-text text-transparent tracking-tight"
            >
              SmartChat
            </motion.h1>

            <motion.h3
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.16, ease: "easeOut" }}
              className="text-[16px] font-medium text-slate-700 tracking-tight"
            >
              How can I help you today?
            </motion.h3>

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.24, ease: "easeOut" }}
              className="text-[13.5px] text-slate-500 max-w-[340px] leading-relaxed"
            >
              Your all-in-one AI workspace for answers, live web search, code, PDFs, and presentations.
            </motion.p>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.34, ease: "easeOut" }}
            className="flex flex-wrap items-center justify-center gap-2 max-w-[460px]"
          >
            {[
              { icon: Globe, label: "Web Search" },
              { icon: Code2, label: "Live Coding" },
              { icon: FileText, label: "PDF Analysis" },
              { icon: Presentation, label: "PPT Decks" },
              { icon: Mic, label: "Voice" }
            ].map(({ icon: Icon, label }, idx) => (
              <motion.span
                key={label}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3, delay: 0.38 + idx * 0.06 }}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-[12px] font-medium text-slate-600 shadow-xs"
              >
                <Icon size={13} className="text-indigo-500" />
                {label}
              </motion.span>
            ))}
          </motion.div>
        </div>
      ) : (
        <>
          {messages
            .filter((msg) => msg.role !== "assistant" || msg.content)
            .map((msg, i, filtered) => {
              let previousUserPrompt = "";
              let previousUserIndex = -1;
              let previousUserAttachment = null;

              if (msg.role === "assistant") {
                for (let j = i - 1; j >= 0; j--) {
                  if (filtered[j].role === "user") {
                    previousUserPrompt = filtered[j].content || "";
                    previousUserIndex = j;
                    previousUserAttachment = filtered[j].attachment || null;
                    break;
                  }
                }
              }

              const regenKey =
                currentConvId && previousUserIndex >= 0
                  ? getRegenKey(previousUserIndex)
                  : null;
              const messageRegenCount = regenKey ? regenCounts[regenKey] || 0 : 0;
              const regenRemaining = Math.max(0, MAX_REGENERATIONS - messageRegenCount);
              const regenDisabled = messageRegenCount >= MAX_REGENERATIONS;

              const canRegenerate =
                Boolean(previousUserPrompt) &&
                (!previousUserAttachment ||
                  Boolean(getAttachmentFile(currentConvId, previousUserIndex)));

              return (
                <motion.div
                  key={msg._id || i}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22, ease: "easeOut" }}
                >
                  <MessageBubble
                    role={msg.role}
                    content={msg.content}
                    images={msg?.images || []}
                    attachment={msg?.attachment || null}
                    artifacts={msg?.artifacts || []}
                    isLoading={isLoading}
                    onEditPrompt={(newPrompt) =>
                      onRunPrompt?.(
                        newPrompt,
                        i,
                        getAttachmentFile(currentConvId, i)
                      )
                    }
                    onRegenerate={
                      canRegenerate
                        ? () =>
                            handleRegenerate(
                              previousUserPrompt,
                              previousUserIndex,
                              previousUserAttachment
                            )
                        : undefined
                    }
                    regenRemaining={regenRemaining}
                    regenDisabled={regenDisabled}
                  />
                </motion.div>
              );
            })}

          {isWaitingForFirstToken && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
            >
              <GeneratingIndicator />
            </motion.div>
          )}
        </>
      )}
      <div ref={bottomRef} />
    </div>
  );
}
