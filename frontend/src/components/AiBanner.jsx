import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, X } from "lucide-react";
import { useEffect } from "react";
export default function AIBanner({ open, title, message, onClose }) {
  useEffect(() => {
    if (!open) return;

    const timer = setTimeout(() => {
      onClose();
    }, 5000);

    return () => clearTimeout(timer);
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{
            y: -30,
            opacity: 0
          }}

          animate={{
            y: 0,
            opacity: 1
          }}

          exit={{
            y: -30,
            opacity: 0
          }}

          transition={{
            duration: 0.2
          }}

          className="fixed top-5 left-1/2 -translate-x-1/2 z-[999] w-[92%] max-w-xl"
        >
          <div className="rounded-2xl border border-amber-200 bg-white shadow-xl shadow-slate-900/10 overflow-hidden">
            <div className="h-1 bg-gradient-to-r from-amber-400 to-orange-500" />

            <div className="flex items-start gap-4 p-4">
              <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200/70 flex items-center justify-center shrink-0">
                <AlertTriangle size={18} className="text-amber-600" />
              </div>

              <div className="flex-1 min-w-0">
                <h3 className="text-slate-900 font-semibold text-[14.5px]">{title}</h3>

                <p className="mt-0.5 text-slate-600 text-[13px] leading-5">{message}</p>
              </div>

              <button
                onClick={onClose}
                className="text-slate-400 hover:text-slate-700 bg-transparent border-none cursor-pointer"
              >
                <X size={17} />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
