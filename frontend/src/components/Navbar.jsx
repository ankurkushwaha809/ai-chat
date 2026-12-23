import { useState } from "react";
import { AlertTriangle, MessageSquare, Zap, X } from "lucide-react";
import { useSelector } from "react-redux";
import { AnimatePresence, motion } from "framer-motion";

export default function Navbar({ onRequireAuth }) {
  const { selectedConversation } = useSelector((state) => state.conversation);
  const { messages } = useSelector((state) => state.message);
  const { userData, authChecked } = useSelector((state) => state.user);
  const [showUpgradeToast, setShowUpgradeToast] = useState(false);

  const handleUpgradeClick = () => {
    setShowUpgradeToast(true);
    setTimeout(() => setShowUpgradeToast(false), 3500);
  };

  return (
    <>
      <div className="h-14 flex items-center justify-between px-5 pl-14 lg:pl-5 border-b border-slate-200 bg-white/95 backdrop-blur-sm shrink-0">
        {/* Left — chat title */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-indigo-50 border border-indigo-100 shrink-0">
            <MessageSquare size={13} className="text-indigo-600" />
          </div>
          <h2 className="text-[14px] font-semibold text-slate-900 tracking-tight truncate max-w-[200px] md:max-w-[400px]">
            {selectedConversation?.title || "AI Chat"}
          </h2>
          <span className="text-[10.5px] font-medium text-slate-500 bg-slate-100 border border-slate-200/80 px-2 py-0.5 rounded-full whitespace-nowrap">
            {messages.length} {messages.length === 1 ? "Message" : "Messages"}
          </span>
        </div>

        {/* Right — Login (when logged out) + Upgrade CTA */}
        <div className="flex items-center gap-2 shrink-0">
          {authChecked && !userData && (
            <button
              type="button"
              onClick={() => onRequireAuth?.()}
              className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-[12.5px] font-medium border-none cursor-pointer shadow-sm transition-all duration-150 shrink-0"
            >
              Login
            </button>
          )}
          <button
            type="button"
            onClick={handleUpgradeClick}
            className="smart-upgrade-btn inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-[12.5px] font-medium border-none cursor-pointer shadow-sm transition-all duration-150 shrink-0"
          >
            <Zap size={13} className="text-amber-400 fill-amber-400" />
            Upgrade
          </button>
        </div>
      </div>

      {authChecked && !userData && (
        <div className="flex items-center justify-center gap-2 px-4 py-2 bg-amber-50 border-b border-amber-200 text-amber-800 text-[12.5px] font-medium shrink-0">
          <AlertTriangle size={14} className="text-amber-600 shrink-0" />
          <span>Login required before chatting.</span>
        </div>
      )}

      {/* Upgrade Coming Soon Toast */}
      <AnimatePresence>
        {showUpgradeToast && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className="fixed top-16 right-5 z-[200] flex items-center gap-3 rounded-2xl bg-white border border-slate-200 shadow-xl shadow-slate-900/10 px-4 py-3 max-w-xs"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 border border-amber-200/70 shrink-0">
              <Zap size={15} className="text-amber-500 fill-amber-400" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-semibold text-slate-900">
                Upgrade coming soon!
              </p>
              <p className="text-[11.5px] text-slate-500">
                Pro plans with higher limits will be available soon.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowUpgradeToast(false)}
              className="text-slate-400 hover:text-slate-700 bg-transparent border-none cursor-pointer"
            >
              <X size={15} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
