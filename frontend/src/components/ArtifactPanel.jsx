import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import Editor from "@monaco-editor/react";
import { FiCode } from "react-icons/fi";
import { detectLanguage } from "../utils/detectLanguage";
import {
  Code2,
  Download,
  Eye,
  FileText,
  Presentation,
  PanelRightClose,
  PanelRightOpen,
  X,
  Copy,
  Check
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function ArtifactPanel() {
  const [tab, setTab] = useState("code");
  const [activeFile, setActiveFile] = useState(0);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const { artifacts } = useSelector((state) => state.message);
  const artifact = artifacts?.[0];

  useEffect(() => {
    if (artifact) {
      setCollapsed(false);
    }
  }, [artifact?.id, artifact?.title]);

  if (!artifact) return null;

  const file = artifact?.files?.[activeFile];
  const pdfFile = artifact?.files?.find((f) => f.name?.toLowerCase().endsWith(".pdf"));
  const pptxFile = artifact?.files?.find((f) => f.name?.toLowerCase().endsWith(".pptx"));
  const isPdfArtifact = artifact.type === "pdf" || Boolean(pdfFile);
  const isPptxArtifact = artifact.type === "pptx" || Boolean(pptxFile);

  // PPTX already has an inline download card inside the chat message.
  if (isPptxArtifact) return null;
  const isDocumentArtifact = isPdfArtifact || isPptxArtifact;
  const pdfDataUrl = pdfFile
    ? `data:application/pdf;base64,${pdfFile.content}`
    : null;
  const pptxDataUrl = pptxFile
    ? `data:application/vnd.openxmlformats-officedocument.presentationml.presentation;base64,${pptxFile.content}`
    : null;
  const htmlFile = artifact?.files?.find((f) => f.name === "index.html");
  const cssFile = artifact?.files?.find((f) => f.name === "style.css");
  const jsFile = artifact?.files?.find((f) => f.name === "script.js");
  const canPreview = Boolean(htmlFile);

  const previewDoc = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1.0"/>
<style>${cssFile?.content || ""}</style>
</head>
<body>
${htmlFile?.content || ""}
<script>${jsFile?.content || ""}</script>
</body>
</html>`;

  const handleCopy = () => {
    navigator.clipboard.writeText(file?.content || "");
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  /* ── Shared code panel content ── */
  const PanelContent = ({ onClose }) => (
    <div className="flex flex-col h-full bg-white">
      {/* Header */}
      <div className="h-14 px-4 border-b border-slate-200 flex items-center gap-3 shrink-0 bg-white">
        <button
          onClick={onClose ?? (() => setCollapsed(true))}
          className="flex items-center justify-center w-7 h-7 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors duration-150 bg-transparent border-none cursor-pointer shrink-0"
        >
          {onClose ? <X size={15} /> : <PanelRightClose size={15} />}
        </button>

        <div className="flex items-center gap-2 flex-1 min-w-0">
          <div className="flex items-center justify-center w-6 h-6 rounded-md bg-indigo-50 border border-indigo-200 shrink-0">
            {isPdfArtifact ? (
              <FileText className="text-indigo-600" size={12} />
            ) : isPptxArtifact ? (
              <Presentation className="text-indigo-600" size={12} />
            ) : (
              <FiCode className="text-indigo-600" size={12} />
            )}
          </div>
          <h2 className="text-[13px] font-semibold text-slate-900 truncate">
            {artifact.title}
          </h2>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {/* Copy / Download button */}
          {isPdfArtifact && pdfDataUrl ? (
            <a
              href={pdfDataUrl}
              download={pdfFile.name}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 rounded-lg transition-colors duration-150 no-underline"
            >
              <Download size={12} />
              Download PDF
            </a>
          ) : isPptxArtifact && pptxDataUrl ? (
            <a
              href={pptxDataUrl}
              download={pptxFile.name}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 rounded-lg transition-colors duration-150 no-underline"
            >
              <Download size={12} />
              Download PPTX
            </a>
          ) : !isDocumentArtifact && tab === "code" ? (
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors duration-150 bg-transparent border-none cursor-pointer"
            >
              {copied ? (
                <Check size={12} className="text-emerald-600" />
              ) : (
                <Copy size={12} />
              )}
              {copied ? "Copied" : "Copy"}
            </button>
          ) : null}

          {!isDocumentArtifact && canPreview && (
            <div className="flex items-center gap-1 bg-slate-100 border border-slate-200 p-1 rounded-lg">
              <button
                onClick={() => setTab("code")}
                className={`flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors duration-150 border-none cursor-pointer
                  ${tab === "code" ? "bg-indigo-600 text-white" : "bg-transparent text-slate-600 hover:text-slate-900"}`}
              >
                <Code2 size={11} /> Code
              </button>
              <button
                onClick={() => setTab("preview")}
                className={`flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors duration-150 border-none cursor-pointer
                  ${tab === "preview" ? "bg-indigo-600 text-white" : "bg-transparent text-slate-600 hover:text-slate-900"}`}
              >
                <Eye size={11} /> Preview
              </button>
            </div>
          )}
        </div>
      </div>

      {/* File tabs */}
      <AnimatePresence>
        {!isDocumentArtifact && tab === "code" && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.15 }}
            className="flex border-b border-slate-200 bg-slate-50 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden shrink-0"
          >
            {artifact.files?.map((f, index) => (
              <button
                key={f.name}
                onClick={() => setActiveFile(index)}
                className={`px-4 py-2.5 text-[11px] font-medium whitespace-nowrap transition-colors duration-150 border-r border-slate-200 relative cursor-pointer bg-transparent
                  ${activeFile === index ? "text-indigo-600 bg-white" : "text-slate-500 hover:text-slate-800"}`}
              >
                {f.name}
                {activeFile === index && (
                  <motion.div
                    layoutId="filetab"
                    className="absolute bottom-0 left-0 right-0 h-[2px] bg-indigo-600 rounded-t-full"
                  />
                )}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Editor / Preview */}
      <div className="flex-1 overflow-hidden">
        {isPdfArtifact ? (
          pdfDataUrl ? (
            <iframe
              title={artifact.title || "PDF preview"}
              src={pdfDataUrl}
              className="w-full h-full bg-white"
            />
          ) : (
            <div className="p-6 text-sm text-rose-300">
              This PDF artifact does not contain a downloadable PDF file.
            </div>
          )
        ) : isPptxArtifact ? (
          pptxDataUrl ? (
            <div className="h-full flex flex-col items-center justify-center p-8 text-center gap-5 bg-slate-50/50">
              <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-center">
                <Presentation className="text-indigo-600" size={28} />
              </div>
              <div className="flex flex-col gap-1.5 max-w-[320px]">
                <h3 className="text-[15.5px] font-semibold text-slate-900">
                  {artifact.title}
                </h3>
                <p className="text-[12px] text-slate-500 truncate">
                  {pptxFile.name}
                </p>
                <p className="text-[12.5px] text-slate-500 mt-1">
                  Your PowerPoint deck is ready to open in PowerPoint, Keynote, or Google Slides.
                </p>
              </div>
              <a
                href={pptxDataUrl}
                download={pptxFile.name}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 hover:opacity-90 text-white text-[13px] font-medium shadow-md shadow-indigo-500/20 transition-all no-underline"
              >
                <Download size={15} />
                Download Presentation (.pptx)
              </a>
            </div>
          ) : (
            <div className="p-6 text-sm text-rose-300">
              This presentation artifact does not contain a downloadable PPTX file.
            </div>
          )
        ) : (
          <AnimatePresence mode="wait">
            {tab === "preview" && canPreview ? (
            <motion.div
              key="preview"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="w-full h-full"
            >
              <iframe
                title="preview"
                sandbox="allow-scripts"
                srcDoc={previewDoc}
                className="w-full h-full bg-white"
              />
            </motion.div>
            ) : (
              <motion.div
                key={`code-${activeFile}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="w-full h-full"
              >
                <Editor
                  theme="vs-dark"
                  language={detectLanguage(file?.name || "")}
                  value={file?.content || ""}
                  options={{
                    readOnly: true,
                    minimap: { enabled: false },
                    fontSize: 13,
                    wordWrap: "on",
                    automaticLayout: true,
                    scrollBeyondLastLine: false,
                    padding: { top: 16 },
                    lineNumbers: "on",
                    renderLineHighlight: "none"
                  }}
                />
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </div>
    </div>
  );

  return (
    <>
      <button
        onClick={() => setMobileOpen(true)}
        className="lg:hidden fixed bottom-24 right-4 z-40 flex items-center gap-2 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-[12px] font-medium shadow-lg shadow-indigo-500/20 border-none cursor-pointer transition-colors duration-150"
      >
        {isPdfArtifact ? (
          <FileText size={13} />
        ) : isPptxArtifact ? (
          <Presentation size={13} />
        ) : (
          <FiCode size={13} />
        )}
        {isPdfArtifact ? "View PDF" : isPptxArtifact ? "Download PPTX" : "View Code"}
      </button>

      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              key="mob-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setMobileOpen(false)}
              className="lg:hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              key="mob-drawer"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.25, ease: "easeInOut" }}
              className="lg:hidden fixed inset-y-0 right-0 z-50 w-[88vw] max-w-[420px] border-l border-white/[0.06] overflow-hidden"
            >
              <PanelContent onClose={() => setMobileOpen(false)} />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <AnimatePresence initial={false}>
        {!collapsed ? (
          <motion.div
            key="open"
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: "clamp(340px, 38%, 680px)", opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: "easeInOut" }}
            className="hidden lg:flex h-full border-l border-slate-200 flex-col overflow-hidden shrink-0 bg-white"
          >
            <PanelContent />
          </motion.div>
        ) : (
          <motion.div
            key="collapsed"
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 48, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: "easeInOut" }}
            className="hidden lg:flex h-full border-l border-slate-200 bg-[#f8fafc] flex-col items-center py-4 gap-3 shrink-0"
          >
            <button
              onClick={() => setCollapsed(false)}
              className="flex items-center justify-center w-8 h-8 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 transition-colors duration-150 bg-transparent border-none cursor-pointer"
            >
              <PanelRightOpen size={15} />
            </button>
            <div className="flex-1 flex items-center justify-center">
              <p
                className="text-[10px] font-medium text-slate-400 tracking-widest uppercase whitespace-nowrap"
                style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
              >
                {artifact.title}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
