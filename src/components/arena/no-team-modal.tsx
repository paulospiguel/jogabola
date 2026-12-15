"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Lock, Plus, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { CreateTeamSheet } from "./create-team-sheet";

interface NoTeamModalProps {
  open: boolean;
  onClose: () => void;
}

export function NoTeamModal({ open, onClose }: NoTeamModalProps) {
  const t = useTranslations("arenaNoTeamModal");
  const tCommon = useTranslations("common");
  const [showCreateSheet, setShowCreateSheet] = useState(false);

  const handleCreateClick = () => {
    setShowCreateSheet(true);
  };

  const handleCloseAll = () => {
    setShowCreateSheet(false);
    onClose();
  };

  return (
    <>
      <AnimatePresence>
        {open && !showCreateSheet && (
          <>
            {/* Backdrop */}
            <motion.div
              key="backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm"
              onClick={onClose}
            />

            {/* Modal */}
            <motion.div
              key="modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="no-team-modal-title"
              initial={{ opacity: 0, scale: 0.93, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 4 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="fixed top-1/2 left-1/2 z-[101] w-[calc(100vw-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-arena-border bg-arena-surface p-6 shadow-2xl"
            >
              {/* Close */}
              <button
                type="button"
                aria-label={tCommon("close")}
                onClick={onClose}
                className="press absolute top-3 right-3 flex size-11 items-center justify-center rounded-full bg-arena-surface-el text-arena-text-muted transition-colors hover:text-arena-text"
              >
                <X size={16} />
              </button>

              {/* Icon */}
              <div className="mb-4 flex size-12 items-center justify-center rounded-2xl border border-arena-primary/25 bg-arena-primary/10">
                <Lock size={20} className="text-arena-primary" />
              </div>

              {/* Content */}
              <h2
                id="no-team-modal-title"
                className="mb-2 text-base font-bold text-arena-text"
              >
                {t("title")}
              </h2>
              <p className="mb-6 text-sm leading-relaxed text-arena-text-sec">
                {t("description")}
              </p>

              {/* Actions */}
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={handleCreateClick}
                  className="press flex h-11 items-center justify-center gap-2 rounded-xl bg-arena-primary text-sm font-semibold text-arena-bg transition-all hover:bg-arena-primary/90"
                >
                  <Plus size={15} />
                  {t("createTeam")}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="press h-11 rounded-xl text-sm font-medium text-arena-text-muted transition-colors hover:text-arena-text-sec"
                >
                  {t("notNow")}
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {showCreateSheet && <CreateTeamSheet onClose={handleCloseAll} />}
    </>
  );
}
