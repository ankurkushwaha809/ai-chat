import { useState, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { FiExternalLink, FiX } from "react-icons/fi";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";
import {
  Copy,
  Check,
  FileText,
  Image as ImageIcon,
  Download,
  Presentation,
  Pencil,
  RefreshCw,
  Share2,
  Volume2,
  VolumeX
} from "lucide-react";

function MessageBubble({
  role,
  content,
  images,
  attachment,
  artifacts = [],
  isLoading = false,
  onEditPrompt,
  onRegenerate,
  regenRemaining = 5,
  regenDisabled = false
}) {
  const isUser = role === "user";
  const [lightboxSrc, setLightboxSrc] = useState(null);
  const [copiedCode, setCopiedCode] = useState("");
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [sharedMsg, setSharedMsg] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(content || "");

  useEffect(() => {
    return () => {
      if (isSpeaking && typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, [isSpeaking]);

  const copyCode = async (code) => {
    await navigator.clipboard.writeText(code);

    setCopiedCode(code);

    setTimeout(() => {
      setCopiedCode("");
    }, 2000);
  };

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(content || "");
      setCopiedMsg(true);
      setTimeout(() => setCopiedMsg(false), 1800);
    } catch (error) {
      console.error("Copy failed:", error);
    }
  };

  const handleShareMessage = async () => {
    const text = content || "";
    try {
      if (navigator.share) {
        await navigator.share({ title: "SmartChat", text });
      } else {
        await navigator.clipboard.writeText(text);
      }
      setSharedMsg(true);
      setTimeout(() => setSharedMsg(false), 1800);
    } catch {
      // User cancelled share sheet
    }
  };

  const handleToggleSpeak = () => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    window.speechSynthesis.cancel();
    const cleanText = (content || "")
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/https?:\/\/\S+/g, " ")
      .replace(/[#*`>_~|]/g, "")
      .replace(/\s+/g, " ")
      .trim();

    if (!cleanText) return;

    const isHindi = /[\u0900-\u097F]/.test(cleanText);
    const utterance = new SpeechSynthesisUtterance(cleanText);
    const voices = window.speechSynthesis.getVoices();

    if (isHindi) {
      utterance.lang = "hi-IN";
      const hindiVoice =
        voices.find((v) => v.lang.toLowerCase() === "hi-in") ||
        voices.find((v) => v.lang.toLowerCase().startsWith("hi")) ||
        voices.find((v) => /hindi/i.test(v.name));
      if (hindiVoice) {
        utterance.voice = hindiVoice;
      }
      utterance.rate = 0.95;
    } else {
      utterance.lang = "en-IN";
      const engVoice =
        voices.find((v) => v.lang.toLowerCase() === "en-in") ||
        voices.find((v) => v.lang.toLowerCase().startsWith("en-")) ||
        null;
      if (engVoice) {
        utterance.voice = engVoice;
      }
    }

    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleSubmitEdit = () => {
    const trimmed = editValue.trim();
    if (!trimmed || isLoading) return;
    setIsEditing(false);
    onEditPrompt?.(trimmed);
  };

  const markdown = (content || "")
    .replace(/```review/gi, "```")
    .replace(/```text/gi, "```")
    .replace(/```[a-zA-Z0-9_-]+\s+id="[^"]*"/g, "```")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/【[^】]*†[^】]*】/g, "");
  return (
    <div className={`group flex flex-col ${isUser ? "items-end" : "items-start"}`}>
      <div
        className={`${isUser ? (isEditing ? "w-full max-w-[92vw] md:max-w-[72%]" : "w-fit max-w-[92vw] md:max-w-[72%]") : "w-full max-w-[94vw] md:max-w-[88%]"} px-4 py-2.5 rounded-2xl break-words overflow-hidden leading-relaxed
        ${
          isUser
            ? "bg-gradient-to-br from-indigo-600 to-violet-600 text-white rounded-tr-sm shadow-sm shadow-indigo-500/15"
            : "text-slate-800 rounded-tl-sm"
        }`}
      >
        {isUser && isEditing ? (
          <div className="flex flex-col gap-2">
            <textarea
              autoFocus
              rows={3}
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmitEdit();
                }
                if (e.key === "Escape") {
                  setIsEditing(false);
                  setEditValue(content || "");
                }
              }}
              className="w-full rounded-xl bg-black/25 border border-white/20 px-3 py-2 text-[14px] text-white outline-none resize-none leading-relaxed"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsEditing(false);
                  setEditValue(content || "");
                }}
                className="px-3 py-1 rounded-lg text-[12px] font-medium bg-white/15 hover:bg-white/25 text-white border-none cursor-pointer transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmitEdit}
                disabled={!editValue.trim() || isLoading}
                className="px-3 py-1 rounded-lg text-[12px] font-medium bg-white text-indigo-700 hover:bg-slate-100 border-none cursor-pointer transition-colors disabled:opacity-50"
              >
                Save &amp; Send
              </button>
            </div>
          </div>
        ) : (
          <>
        {isUser && attachment && (
          <div className="mb-2 inline-flex max-w-full items-center gap-2 rounded-lg bg-black/20 border border-white/15 px-2.5 py-1.5 text-[12px] text-white/95">
            {attachment.type === "application/pdf" ||
            attachment.name?.toLowerCase().endsWith(".pdf") ? (
              <FileText size={14} className="text-red-300 shrink-0" />
            ) : (
              <ImageIcon size={14} className="text-indigo-200 shrink-0" />
            )}
            <span className="truncate max-w-[240px] font-medium">
              {attachment.name}
            </span>
          </div>
        )}
        {images.length > 0 && (
          <div className="flex flex-wrap gap-3 mt-4">
            {images.map((img, i) => (
              <img
                key={i}
                src={img}
                loading="lazy"
                onClick={() => setLightboxSrc(img)}
                onError={(e) => e.currentTarget.remove()}
                className="w-40 h-28 rounded-xl object-cover border border-white/10 cursor-zoom-in hover:opacity-90 transition"
              />
            ))}
          </div>
        )}
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            h1: ({ children }) => (
              <h1 className="text-[22px] font-bold text-slate-900 mt-5 first:mt-0 mb-3 tracking-tight">
                {children}
              </h1>
            ),

            h2: ({ children }) => (
              <h2 className="text-[18px] font-semibold text-slate-900 mt-5 first:mt-0 mb-2.5 pb-1.5 border-b border-slate-200 tracking-tight">
                {children}
              </h2>
            ),

            h3: ({ children }) => (
              <h3 className="text-[15.5px] font-semibold text-slate-900 mt-4 first:mt-0 mb-1.5">
                {children}
              </h3>
            ),

            h4: ({ children }) => (
              <h4 className="text-[14px] font-semibold text-slate-800 mt-3 first:mt-0 mb-1">
                {children}
              </h4>
            ),

            p: ({ children }) => (
              <p
                className={`${isUser ? "mb-0 text-[14.5px] leading-relaxed text-white" : "mb-3 last:mb-0 text-[14.5px] leading-7 text-slate-700"} whitespace-pre-wrap break-words`}
              >
                {children}
              </p>
            ),

            strong: ({ children }) => (
              <strong className={isUser ? "font-semibold text-white" : "font-semibold text-slate-900"}>
                {children}
              </strong>
            ),

            ul: ({ children }) => (
              <ul className="list-disc pl-5 space-y-1.5 my-2.5 marker:text-indigo-500 text-[14.5px] leading-7 text-slate-700">
                {children}
              </ul>
            ),

            ol: ({ children }) => (
              <ol className="list-decimal pl-5 space-y-1.5 my-2.5 marker:text-indigo-600 marker:font-medium text-[14.5px] leading-7 text-slate-700">
                {children}
              </ol>
            ),

            li: ({ children }) => <li className="pl-1">{children}</li>,

            blockquote: ({ children }) => (
              <blockquote className="my-3 border-l-2 border-indigo-500 bg-indigo-50/70 px-4 py-2.5 rounded-r-xl text-slate-700 text-[14px] leading-relaxed">
                {children}
              </blockquote>
            ),

            hr: () => <hr className="my-5 border-slate-200" />,

            table: ({ children }) => (
              <div className="overflow-x-auto my-4 rounded-xl border border-slate-200 bg-white shadow-xs">
                <table className="min-w-full border-collapse text-[13.5px]">
                  {children}
                </table>
              </div>
            ),

            tr: ({ children }) => (
              <tr className="even:bg-slate-50/70 border-b border-slate-200 last:border-b-0">
                {children}
              </tr>
            ),

            th: ({ children }) => (
              <th className="border-r border-slate-200 last:border-r-0 bg-slate-50 px-3.5 py-2.5 text-left text-[12px] font-semibold uppercase tracking-wide text-slate-700 whitespace-nowrap">
                {children}
              </th>
            ),

            td: ({ children }) => (
              <td className="border-r border-slate-200 last:border-r-0 px-3.5 py-2.5 align-top leading-6 text-slate-700 whitespace-pre-line">
                {children}
              </td>
            ),

            a: ({ href, children }) => (
              <a
                href={href}
                target="_blank"
                rel="noreferrer"
                className="text-indigo-600 hover:text-indigo-700 underline inline-flex items-center gap-1"
              >
                {children}
                <FiExternalLink size={11} />
              </a>
            ),

            img: ({ src }) => {
              if (!src) return null;

              return (
                <img
                  src={src}
                  loading="lazy"
                  onClick={() => setLightboxSrc(src)}
                  onError={(e) => e.currentTarget.remove()}
                  className="w-40 h-28 rounded-xl object-cover cursor-pointer"
                />
              );
            },

            code({ className, children }) {
              const value = String(children)
                .replace(/^\s*```[^\n]*\n/, "")
                .replace(/\n```\s*$/, "")
                .trim();

              if (!className) {
                return (
                  <code className="px-1.5 py-0.5 rounded-md bg-indigo-50 border border-indigo-200/70 font-mono text-[13px] text-indigo-700">
                    {value}
                  </code>
                );
              }

              const language = className.replace("language-", "");

              return (
                <div className="my-4 overflow-hidden rounded-xl border border-white/10 bg-[#111318]">
                  <div className="flex items-center justify-between bg-[#1b1d24] border-b border-white/10 px-4 py-2">
                    <span className="uppercase text-xs text-slate-400">{language}</span>

                    <button
                      onClick={() => copyCode(value)}
                      className="flex items-center gap-1 text-xs"
                    >
                      {copiedCode === value ? (
                        <>
                          <Check size={14} />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy size={14} />
                          Copy
                        </>
                      )}
                    </button>
                  </div>

                  <SyntaxHighlighter
                    language={language}
                    style={oneDark}
                    showLineNumbers
                    lineNumberStyle={{
                      minWidth: "2.25em",
                      paddingRight: "14px",
                      color: "#475569",
                      userSelect: "none"
                    }}
                    codeTagProps={{
                      style: {
                        fontFamily:
                          'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
                        whiteSpace: "pre"
                      }
                    }}
                    customStyle={{
                      margin: 0,
                      padding: "16px",
                      background: "#0d1117",
                      fontSize: "13px",
                      lineHeight: "1.6",
                      overflowX: "auto"
                    }}
                  >
                    {value}
                  </SyntaxHighlighter>
                </div>
              );
            }
          }}
        >
          {markdown}
        </ReactMarkdown>

        {!isUser && artifacts.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {artifacts.map((artifact, idx) => {
              const pptxFile = artifact?.files?.find((f) =>
                f.name?.toLowerCase().endsWith(".pptx")
              );
              const pdfFile = artifact?.files?.find((f) =>
                f.name?.toLowerCase().endsWith(".pdf")
              );
              const isPptx = artifact?.type === "pptx" || Boolean(pptxFile);
              const isPdf = artifact?.type === "pdf" || Boolean(pdfFile);
              const targetFile = pptxFile || pdfFile;

              if (!targetFile || (!isPptx && !isPdf)) return null;

              const href = isPptx
                ? `data:application/vnd.openxmlformats-officedocument.presentationml.presentation;base64,${targetFile.content}`
                : `data:application/pdf;base64,${targetFile.content}`;

              return (
                <a
                  key={artifact.id || idx}
                  href={href}
                  download={targetFile.name}
                  className="inline-flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3.5 py-2.5 text-slate-800 shadow-xs transition-colors no-underline"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 border border-indigo-200 shrink-0">
                    {isPptx ? (
                      <Presentation size={16} className="text-indigo-600" />
                    ) : (
                      <FileText size={16} className="text-red-500" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-medium text-slate-900 truncate max-w-[260px]">
                      {artifact.title || targetFile.name}
                    </p>
                    <p className="text-[10.5px] text-slate-500 truncate max-w-[260px]">
                      {targetFile.name}
                    </p>
                  </div>
                  <span className="ml-1 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-2.5 py-1.5 text-[11px] font-medium text-white shrink-0">
                    <Download size={12} />
                    {isPptx ? "PPTX" : "PDF"}
                  </span>
                </a>
              );
            })}
          </div>
        )}
          </>
        )}
      </div>

      {/* Action bar — Copy / Edit / Share on user prompts; Copy / Like / Dislike / Speak / Share / Regenerate on responses */}
      {!isEditing && (
        <div
          className={`mt-1.5 px-2 flex items-center gap-1 transition-opacity duration-150 ${
            isUser
              ? "justify-end opacity-0 group-hover:opacity-100 focus-within:opacity-100"
              : "justify-start opacity-80 group-hover:opacity-100"
          }`}
        >
          <button
            type="button"
            onClick={handleCopyMessage}
            title={copiedMsg ? "Copied!" : "Copy"}
            aria-label="Copy message"
            className="flex items-center justify-center w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 bg-transparent border-none cursor-pointer transition-colors"
          >
            {copiedMsg ? (
              <Check size={14} className="text-emerald-400" />
            ) : (
              <Copy size={14} />
            )}
          </button>

          {isUser ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setEditValue(content || "");
                  setIsEditing(true);
                }}
                disabled={isLoading}
                title="Edit prompt"
                aria-label="Edit prompt"
                className="flex items-center justify-center w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 bg-transparent border-none cursor-pointer transition-colors disabled:opacity-40"
              >
                <Pencil size={13} />
              </button>
              <button
                type="button"
                onClick={handleShareMessage}
                title={sharedMsg ? "Shared / Copied!" : "Share prompt"}
                aria-label="Share prompt"
                className="flex items-center justify-center w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 bg-transparent border-none cursor-pointer transition-colors"
              >
                {sharedMsg ? (
                  <Check size={14} className="text-emerald-400" />
                ) : (
                  <Share2 size={13} />
                )}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={handleToggleSpeak}
                title={isSpeaking ? "Stop reading" : "Read aloud"}
                aria-label={isSpeaking ? "Stop reading" : "Read aloud"}
                className={`flex items-center justify-center w-7 h-7 rounded-lg hover:bg-slate-100 bg-transparent border-none cursor-pointer transition-colors ${
                  isSpeaking
                    ? "text-indigo-600"
                    : "text-slate-400 hover:text-slate-700"
                }`}
              >
                {isSpeaking ? <VolumeX size={14} /> : <Volume2 size={14} />}
              </button>
              <button
                type="button"
                onClick={handleShareMessage}
                title={sharedMsg ? "Shared / Copied!" : "Share response"}
                aria-label="Share response"
                className="flex items-center justify-center w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 bg-transparent border-none cursor-pointer transition-colors"
              >
                {sharedMsg ? (
                  <Check size={14} className="text-emerald-400" />
                ) : (
                  <Share2 size={13} />
                )}
              </button>
              {onRegenerate && (
                <button
                  type="button"
                  onClick={onRegenerate}
                  disabled={isLoading || regenDisabled}
                  title={
                    regenDisabled
                      ? "Regenerate limit reached (5/5)"
                      : `Regenerate response (${regenRemaining}/5 left)`
                  }
                  aria-label="Regenerate response"
                  className="inline-flex items-center gap-1 px-1.5 h-7 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 bg-transparent border-none cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <RefreshCw size={13} />
                  {regenDisabled && (
                    <span className="text-[10px] font-medium">5/5</span>
                  )}
                </button>
              )}
            </>
          )}
        </div>
      )}

      {lightboxSrc && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-6"
          onClick={() => setLightboxSrc(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxSrc(null)}
            className="absolute top-5 right-5 text-white/80 hover:text-white bg-white/10 rounded-full p-2"
          >
            <FiX size={20} />
          </button>
          <img
            src={lightboxSrc}
            onClick={(e) => e.stopPropagation()}
            className="max-w-[90vw] max-h-[85vh] rounded-2xl border border-white/10 shadow-2xl object-contain"
          />
        </div>
      )}
    </div>
  );
}

export default MessageBubble;
