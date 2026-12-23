"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Check, Shield, Shirt } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { setMyAthleteStatus } from "@/actions/team-staff.actions";
import { Loader } from "@/components/ui/loader";
import { useTeams } from "@/hooks/use-teams";
import { useToast } from "@/hooks/use-toast-custom";
import { invalidateRosterQueries, staffErrorKey } from "@/lib/staff-ui";
import { Button } from "../ui/button";
import { BottomSheet } from "./bottom-sheet";

interface AthletePromptStepProps {
  teamId: number;
  teamName: string;
  expectedAccountId?: string;
  onClose: () => void;
}

/** Post-create step: the owner chooses whether to join the roster. */
export function AthletePromptStep({
  teamId,
  teamName,
  expectedAccountId,
  onClose,
}: AthletePromptStepProps) {
  const t = useTranslations("arenaCreateTeam");
  const entry = useTranslations("entry");
  const tStaff = useTranslations("teamStaff");
  const { toast } = useToast();
  const { refetch } = useTeams();
  const queryClient = useQueryClient();
  const [joining, setJoining] = useState(false);
  const [sessionChanged, setSessionChanged] = useState(false);

  const handleJoinRoster = async () => {
    if (joining) return;
    setJoining(true);
    try {
      const result = await setMyAthleteStatus({
        teamId,
        isAthlete: true,
        expectedAccountId,
      });
      if (!result.success) {
        if (result.error.code === "UNAUTHORIZED") setSessionChanged(true);
        else toast.error(tStaff(staffErrorKey(result.error.code)));
        return;
      }
      await Promise.allSettled([
        refetch(),
        invalidateRosterQueries(queryClient),
      ]);
      onClose();
    } catch {
      toast.error(tStaff(staffErrorKey(undefined)));
    } finally {
      setJoining(false);
    }
  };

  return (
    <BottomSheet
      title={t("success", { name: teamName })}
      hideClose={joining}
      onClose={() => {
        if (sessionChanged) window.location.reload();
        else if (!joining) onClose();
      }}
    >
      {sessionChanged ? (
        <div className="flex flex-col gap-4 p-5 text-center">
          <p role="alert" className="text-arena-body text-arena-text">
            {entry("sessionChanged")}
          </p>
          <Button
            type="button"
            className="press w-full"
            onClick={() => window.location.reload()}
          >
            {entry("refresh")}
          </Button>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3.5 overflow-auto px-5 pt-8 pb-8 text-center">
          <div className="flex size-16 items-center justify-center rounded-arena-card bg-arena-primary/10 text-arena-primary">
            <Shield size={32} />
          </div>
          <p className="text-arena-body text-arena-text-sec">
            {t("successSubtitle")}
          </p>

          <div className="mt-3 w-full rounded-arena-card border border-arena-border bg-arena-surface p-4 text-left">
            <div className="flex items-start gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-arena-control border border-arena-primary/20 bg-arena-primary/10 text-arena-primary">
                <Shirt size={16} strokeWidth={2} />
              </span>
              <div className="min-w-0">
                <p className="text-arena-body font-bold text-arena-text">
                  {t("athletePrompt.title")}
                </p>
                <p className="mt-0.5 text-arena-meta text-arena-text-muted">
                  {t("athletePrompt.sub")}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-1 flex w-full flex-col gap-2.5 md:flex-row-reverse">
            <Button
              aria-busy={joining}
              className="press h-[50px] w-full rounded-arena-card bg-arena-primary text-arena-section font-bold text-arena-on-primary hover:bg-arena-primary/90 md:flex-1"
              disabled={joining}
              onClick={handleJoinRoster}
              type="button"
            >
              {joining ? <Loader /> : <Check size={16} strokeWidth={2.5} />}
              {t("athletePrompt.yes")}
            </Button>
            <Button
              className="press h-[50px] w-full rounded-arena-card border border-arena-border bg-arena-surface text-arena-section font-bold text-arena-text-sec hover:bg-arena-surface-el md:flex-1"
              disabled={joining}
              onClick={onClose}
              type="button"
              variant="outline"
            >
              {t("athletePrompt.no")}
            </Button>
          </div>
        </div>
      )}
    </BottomSheet>
  );
}
