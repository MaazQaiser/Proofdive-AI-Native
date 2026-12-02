"use client";

import { usePathname, useRouter } from "next/navigation";

import { StorageKeys } from "@/lib/proofdiveStorageKeys";
import { readJson, removeKey } from "@/lib/storage";

const SHOW_TESTING_SHORTCUTS = false;

const linkClassName =
  "text-overline text-text-secondary underline decoration-current/30 underline-offset-4 transition hover:text-foreground";

/**
 * Testing scaffolding — one quiet fixed row, bottom-left, out of the product
 * UI: the "Reset flow" control plus, on the login screen only, the role
 * quick-logins (Super Admin / Org Admin / Partner). Grouped here so
 * demo/testing shortcuts never sit inside real product screens. It stands on
 * a small pane of glass because the auth pages now have the sea along their
 * foot, and bare grey type over moving water is not readable.
 */
export function ResetFlowCta() {
  const router = useRouter();
  const pathname = usePathname();
  const showRoleLinks = pathname === "/login";

  function reset() {
    removeKey(StorageKeys.roleProfile);
    removeKey(StorageKeys.experiences);
    removeKey(StorageKeys.trainingProgress);
    removeKey(StorageKeys.coachJourneyView);
    removeKey(StorageKeys.coachFinalReadinessReportId);
    removeKey(StorageKeys.storyboardDraft);
    removeKey(StorageKeys.storyboardFromCraft);
    removeKey(StorageKeys.storyboardCraftEditing);
    removeKey(StorageKeys.storyboardDives);
    removeKey(StorageKeys.reports);
    removeKey(StorageKeys.interviewSessionPrefs);
    removeKey(StorageKeys.candidateAccessedReportIds);
    removeKey(StorageKeys.candidatePostInterviewUpgradeNudgeSeen);
    removeKey(StorageKeys.orgAdminAccountActivated);
    removeKey(StorageKeys.partnerAccountActivated);
    // Without these two, "Reset flow" leaves the demo running: the flag is
    // sticky, so the next "fresh" user gets a composer pre-filled with the
    // demo persona's answers, and savedRoles still lists her role.
    removeKey(StorageKeys.storyboardDemoMode);
    removeKey(StorageKeys.savedRoles);

    // Hard reload guarantees a full remount so onboarding state re-reads the
    // now-cleared storage — a client-side push to the same route wouldn't.
    window.location.href = "/onboarding";
  }

  function goOrgAdminDemo() {
    if (readJson<boolean>(StorageKeys.orgAdminAccountActivated) === true) {
      router.push("/orgadmin/overview");
      return;
    }
    router.push("/orgadmin/accept-invite");
  }

  function goPartnerDemo() {
    if (readJson<boolean>(StorageKeys.partnerAccountActivated) === true) {
      router.push("/partner/overview");
      return;
    }
    router.push("/partner/accept-invite");
  }

  // Hidden for now at Kashif's request (2026-12-02); flip to bring it back.
  if (!SHOW_TESTING_SHORTCUTS) return null;

  return (
    <div className="glass-pane fixed bottom-4 left-4 z-50 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-full px-4 py-1.5 print:hidden">
      <button type="button" onClick={reset} className={linkClassName} aria-label="Reset flow">
        Reset flow
      </button>
      {showRoleLinks ? (
        <>
          <button
            type="button"
            onClick={() => router.push("/superadmin/overview")}
            className={linkClassName}
          >
            Super Admin login →
          </button>
          <button type="button" onClick={goOrgAdminDemo} className={linkClassName}>
            Organization Admin login →
          </button>
          <button type="button" onClick={goPartnerDemo} className={linkClassName}>
            Partner login →
          </button>
        </>
      ) : null}
    </div>
  );
}
