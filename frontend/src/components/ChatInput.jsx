
import { useState, useEffect, useMemo, useRef } from "react";
import {
  Send,
  Paperclip,
  Square,
  Zap,
  MessageSquare,
  Code2,
  Globe,
  FileText,
  Presentation,
  X,
  Mic,
  MicOff
} from "lucide-react";

import { useDispatch, useSelector } from "react-redux";

import {
  addMessage,
  appendToLastMessage,
  setLastMessageMeta,
  setArtifacts,
  setIsLoading,
  setMessages
} from "../redux/message.slice";

import { sendPromptStream } from "../features/agent.api";
import { truncateMessages } from "../features/message.api";

import {
  clearAttachmentFilesFrom,
  saveAttachmentFile
} from "../utils/attachmentCache";

import {
  createConversation,
  updateConversations
} from "../features/conversation.api";

import {
  addConversation,
  setConvTitle,
  setSelectedConversation
} from "../redux/conversation.slice";

export default function ChatInput({
  setBanner,
  queuedPrompt,
  onQueuedPromptHandled,
  onRequireAuth
}) {
  const [selectedAgent, setSelectedAgent] = useState("auto");
  const [value, setValue] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [micSeconds, setMicSeconds] = useState(0);
  const [selectedFile, setSelectedFile] = useState(null);

  const recognitionRef = useRef(null);
  const speechBaseTextRef = useRef("");
  const abortControllerRef = useRef(null);
  const textareaRef = useRef(null);
  const fileRef = useRef(null);

  const dispatch = useDispatch();

  const { selectedConversation } = useSelector(
    (state) => state.conversation
  );
  const { userData } = useSelector((state) => state.user);

  const { messages, isLoading } = useSelector(
    (state) => state.message
  );

  // Voice recording timer
  useEffect(() => {
    if (!isListening) {
      setMicSeconds(0);
      return;
    }

    const timer = setInterval(() => {
      setMicSeconds((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [isListening]);

  const formatMicTime = (totalSeconds) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;

    return `${mins}:${String(secs).padStart(2, "0")}`;
  };

  // Image preview
  const imagePreviewUrl = useMemo(() => {
    if (selectedFile?.type?.startsWith("image/")) {
      return URL.createObjectURL(selectedFile);
    }

    return null;
  }, [selectedFile]);

  useEffect(() => {
    return () => {
      if (imagePreviewUrl) {
        URL.revokeObjectURL(imagePreviewUrl);
      }
    };
  }, [imagePreviewUrl]);

  // Automatically resize textarea
  useEffect(() => {
    const textarea = textareaRef.current;

    if (!textarea) return;

    textarea.style.height = "auto";

    const newHeight = Math.min(textarea.scrollHeight, 200);

    textarea.style.height = `${newHeight}px`;
  }, [value]);

  // Agent placeholders
  const placeholders = {
    auto: "Ask SmartChat...",
    chat: "Chat with SmartChat...",
    coding: "Describe the software you want...",
    search: "Search the web...",
    pdf: "Describe the PDF or ask about an uploaded PDF...",
    ppt: "Describe the presentation you want..."
  };

  // Available agents
  const agents = [
    {
      id: "auto",
      icon: Zap,
      label: "Auto"
    },
    {
      id: "chat",
      icon: MessageSquare,
      label: "Chat"
    },
    {
      id: "coding",
      icon: Code2,
      label: "Coding"
    },
    {
      id: "search",
      icon: Globe,
      label: "Search"
    },
    {
      id: "pdf",
      icon: FileText,
      label: "PDF"
    },
    {
      id: "ppt",
      icon: Presentation,
      label: "PPT"
    }
  ];

  // Speech recognition
  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) return;

    const recognition = new SpeechRecognition();

    recognition.lang = "en-IN";
    recognition.interimResults = true;
    recognition.continuous = true;

    recognition.onresult = (event) => {
      let transcript = "";

      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }

      const base = speechBaseTextRef.current;
      const addition = transcript.trim();

      setValue(
        base && addition
          ? `${base} ${addition}`
          : base || addition
      );
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;

    return () => {
      recognition.stop();
      recognitionRef.current = null;
    };
  }, []);

  // Toggle microphone
  const toggleMic = () => {
    if (!recognitionRef.current) {
      alert("Speech Recognition not supported");
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      speechBaseTextRef.current = value.trim();

      try {
        recognitionRef.current.start();
        setIsListening(true);
      } catch (error) {
        console.error("Speech recognition error:", error);
      }
    }
  };

  // Stop generating
  const handleStop = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
  };

  // Send message
  const handleSend = async (
    overridePrompt,
    replaceFromIndex = null,
    overrideFile = null
  ) => {
    const prompt = (
      typeof overridePrompt === "string"
        ? overridePrompt
        : value
    ).trim();

    if (!prompt || isLoading) return;

    if (!userData) {
      onRequireAuth?.();
      return;
    }

    const fileToSend = overrideFile ?? selectedFile;

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    }

    speechBaseTextRef.current = "";

    dispatch(setIsLoading(true));

    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    try {
      let conversation = selectedConversation;

      // Create new conversation
      if (!conversation) {
        const newConversation = await createConversation();

        dispatch(addConversation(newConversation));
        dispatch(setSelectedConversation(newConversation));

        conversation = newConversation;
      }

      // Regenerate message
      if (
        typeof replaceFromIndex === "number" &&
        replaceFromIndex >= 0
      ) {
        const keptMessages = messages.slice(0, replaceFromIndex);

        dispatch(setMessages(keptMessages));
        dispatch(setArtifacts([]));

        try {
          await truncateMessages(
            conversation._id,
            replaceFromIndex
          );
        } catch (err) {
          console.error(
            "Failed to truncate messages in DB:",
            err
          );
        }
      }

      // Update conversation title
      if (conversation.title === "New Chat") {
        await updateConversations(
          conversation._id,
          prompt.slice(0, 40)
        );

        dispatch(
          setConvTitle({
            conversationId: conversation._id,
            title: prompt.slice(0, 40)
          })
        );
      }

      // Attachment details
      const attachment = fileToSend
        ? {
          name: fileToSend.name,
          type: fileToSend.type,
          size: fileToSend.size
        }
        : null;

      const userMessageIndex =
        typeof replaceFromIndex === "number" &&
          replaceFromIndex >= 0
          ? replaceFromIndex
          : messages.length;

      if (
        typeof replaceFromIndex === "number" &&
        replaceFromIndex >= 0
      ) {
        clearAttachmentFilesFrom(
          conversation._id,
          replaceFromIndex
        );
      }

      if (fileToSend) {
        saveAttachmentFile(
          conversation._id,
          userMessageIndex,
          fileToSend
        );
      }

      dispatch(
        addMessage({
          role: "user",
          content: prompt,
          attachment
        })
      );

      if (typeof overridePrompt !== "string") {
        setValue("");
      }

      const formData = new FormData();

      formData.append("conversationId", conversation._id);
      formData.append("prompt", prompt);
      formData.append("agent", selectedAgent);

      if (fileToSend) {
        formData.append("file", fileToSend);
      }

      if (!overrideFile) {
        setSelectedFile(null);

        if (fileRef.current) {
          fileRef.current.value = "";
        }
      }

      // Add empty assistant message
      dispatch(
        addMessage({
          role: "assistant",
          content: "",
          images: []
        })
      );

      // Stream response
      await sendPromptStream(formData, {
        signal: abortController.signal,

        onToken: ({ content }) => {
          dispatch(appendToLastMessage(content));
        },

        onDone: ({ images, artifacts }) => {
          dispatch(
            setLastMessageMeta({
              images,
              artifacts: artifacts || []
            })
          );

          if (artifacts) {
            dispatch(setArtifacts(artifacts));
          }
        },

        onError: ({ message }) => {
          setBanner({
            open: true,
            title: "Something went wrong",
            message: message || "Please try again."
          });
        }
      });

    } catch (error) {
      if (error.name === "AbortError") {
        return;
      }

      setBanner({
        open: true,
        title:
          error.response?.data?.title ||
          "Something went wrong",
        message:
          error.response?.data?.message ||
          error.message ||
          "Please try again."
      });

    } finally {
      abortControllerRef.current = null;
      dispatch(setIsLoading(false));
    }
  };

  // Handle queued prompts
  useEffect(() => {
    if (queuedPrompt?.text && !isLoading) {
      const {
        text,
        replaceFromIndex,
        file
      } = queuedPrompt;

      onQueuedPromptHandled?.();

      handleSend(
        text,
        replaceFromIndex,
        file || null
      );
    }
  }, [queuedPrompt?.id]);

  // Keyboard handling
  const handleKeyDown = (e) => {
    // Shift + Enter = New line
    if (e.key === "Enter" && e.shiftKey) {
      return;
    }

    // Enter = Send message
    if (e.key === "Enter") {
      e.preventDefault();

      if (!e.nativeEvent.isComposing && value.trim() && !isLoading) {
        handleSend();
      }
    }
  };

  return (
    <div className="w-full overflow-hidden px-3 md:px-5 py-2.5 border-t border-slate-200 bg-white">

      <div className="smart-composer flex flex-col gap-1.5 rounded-2xl px-3.5 pt-2.5 pb-2 max-w-4xl mx-auto">

        {/* Agent selection */}
        <div className="flex w-full gap-1.5 pr-1 flex-wrap">

          {agents.map((agent) => {
            const Icon = agent.icon;
            const isActive = selectedAgent === agent.id;

            return (
              <button
                key={agent.id}
                type="button"
                onClick={() => setSelectedAgent(agent.id)}
                className={`
                  flex-shrink-0
                  inline-flex items-center gap-1.5
                  px-3 py-1.5 rounded-full
                  text-xs font-medium border
                  cursor-pointer transition-all
                  ${isActive
                    ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white border-transparent shadow-sm shadow-indigo-500/25"
                    : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-slate-900"
                  }
                `}
              >
                <Icon
                  size={13}
                  className={
                    isActive
                      ? "text-white"
                      : "text-slate-500"
                  }
                />

                {agent.label}
              </button>
            );
          })}

        </div>

        {/* Selected file preview */}
        {selectedFile && (
          <div className="my-2">

            <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">

              {selectedFile.type === "application/pdf" ? (
                <FileText
                  size={16}
                  className="text-red-500"
                />
              ) : (
                imagePreviewUrl && (
                  <img
                    src={imagePreviewUrl}
                    alt={selectedFile.name}
                    className="h-10 w-10 rounded-xl object-cover"
                  />
                )
              )}

              <div>
                <p className="text-xs font-medium text-slate-800">
                  {selectedFile.name}
                </p>

                <p className="text-[10px] text-slate-500">
                  {Math.ceil(selectedFile.size / 1024)} KB
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedFile(null);

                  if (fileRef.current) {
                    fileRef.current.value = "";
                  }
                }}
                className="ml-2 bg-transparent border-none cursor-pointer"
              >
                <X
                  size={14}
                  className="text-slate-400 hover:text-slate-700"
                />
              </button>

            </div>
          </div>
        )}

        {/* Auto-resizing Chat Input */}
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          onPaste={(e) => {
            const items = e.clipboardData?.items;

            if (!items) return;

            for (const item of items) {
              if (item.type.startsWith("image/")) {
                const file = item.getAsFile();

                if (file) {
                  e.preventDefault();
                  setSelectedFile(file);
                }

                break;
              }
            }
          }}
          placeholder={placeholders[selectedAgent]}
          rows={1}
          disabled={isLoading}
          className="w-full bg-transparent outline-none resize-none text-[14px] text-slate-900 placeholder:text-slate-400 leading-relaxed [scrollbar-width:none] [&::-webkit-scrollbar]:hidden disabled:opacity-50 overflow-y-auto"
          style={{
            minHeight: "28px",
            maxHeight: "200px"
          }}
        />

        {/* Bottom controls */}
        <div className="flex items-center justify-between">

          {/* Attach + microphone */}
          <div className="flex items-center gap-1">

            <input
              ref={fileRef}
              type="file"
              hidden
              accept=".pdf,image/*"
              onChange={(e) => {
                const file = e.target.files[0];

                if (file) {
                  setSelectedFile(file);
                }
              }}
            />

            {/* Attach file */}
            <button
              type="button"
              aria-label="Attach PDF or image"
              title="Attach PDF or image"
              className="flex items-center justify-center w-8 h-8 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 border border-transparent transition-all duration-150 bg-transparent cursor-pointer"
              onClick={() => fileRef.current?.click()}
            >
              <Paperclip size={15} />
            </button>

            {/* Microphone */}
            <button
              type="button"
              aria-label={
                isListening
                  ? "Stop voice input"
                  : "Start voice input"
              }
              title={
                isListening
                  ? "Stop voice input"
                  : "Start voice input"
              }
              onClick={toggleMic}
              className={`flex items-center justify-center w-8 h-8 rounded-lg border-none transition-all cursor-pointer ${isListening
                  ? "bg-red-500 text-white"
                  : "bg-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100"
                }`}
            >
              {isListening ? (
                <MicOff size={15} />
              ) : (
                <Mic size={15} />
              )}
            </button>

            {/* Recording timer */}
            {isListening && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 border border-red-200 px-2.5 py-1 text-[11.5px] font-medium font-mono text-red-600 tabular-nums">

                <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />

                {formatMicTime(micSeconds)}

              </span>
            )}

          </div>

          {/* Character count + Send/Stop */}
          <div className="flex items-center gap-2.5">

            <span className="text-[11px] font-mono text-slate-400 tabular-nums hidden sm:inline">
              {value.length} / 3,000
            </span>

            <button
              type="button"
              aria-label={
                isLoading
                  ? "Stop generating"
                  : "Send message"
              }
              title={
                isLoading
                  ? "Stop generating"
                  : "Send message"
              }
              onClick={isLoading ? handleStop : handleSend}
              disabled={!isLoading && !value.trim()}
              className={`flex items-center justify-center w-8 h-8 rounded-lg border-none cursor-pointer transition-all duration-150
                ${isLoading
                  ? "bg-slate-900 text-white hover:bg-slate-700"
                  : value.trim()
                    ? "bg-gradient-to-br from-indigo-600 to-violet-600 hover:opacity-90 text-white shadow-sm shadow-indigo-500/25"
                    : "bg-slate-100 text-slate-400 cursor-not-allowed"
                }`}
            >
              {isLoading ? (
                <Square size={12} fill="currentColor" />
              ) : (
                <Send size={14} />
              )}
            </button>

          </div>
        </div>

      </div>

      <p className="text-center text-[11px] text-slate-400 mt-2">
        SmartChat can make mistakes. Verify important info.
      </p>

    </div>
  );
}
