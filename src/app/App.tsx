import React, { useEffect, useRef, useState } from "react";
import { EDRForm } from "./components/EDRForm.js";
import { EDRViewer } from "./components/EDRViewer.js";
import { CalculationRunViewer } from "./components/CalculationRunViewer.js";
import { DeclarationViewer } from "./components/DeclarationViewer.js";
import { FilingOutputViewer } from "./components/FilingOutputViewer.js";
import { AuditPackageViewer } from "./components/AuditPackageViewer.js";
import { GovernanceRecorder } from "./components/GovernanceRecorder.js";
import { ExportPanel } from "./components/ExportPanel.js";
import { ImportWizard } from "./components/import/ImportWizard.js";
import { PipelineStepIndicator } from "./components/PipelineStepIndicator.js";
import { Sidebar } from "./components/layout/Sidebar.js";
import { Header } from "./components/layout/Header.js";
import { EmptyState } from "./components/onboarding/EmptyState.js";
import { colors, typography, themeVariables, type ThemeMode } from "./styles/tokens.js";
import { clearDemoRuntimeClientState, persistDemoRuntimeContextId } from "./demo/demoReset.js";
import { ApiClientError, useApi } from "./hooks/useApi.js";
import { getSupabaseAuthClient } from "./auth/client.js";
import { emitAuthEvent } from "./auth/authAuditFrontend.js";
import type { DemoWorkspaceStateResponse } from "../api/types.js";

const STORAGE_KEY = "lexcarb.theme";
const CONTENT_MAX_WIDTH = 1360;
const APP_RESPONSIVE_CSS = `
.lc-app-shell {
  display: flex;
  align-items: stretch;
}
.lc-app-signals {
  padding: 10px 32px;
}
.lc-app-main {
  padding: 20px 32px 36px;
}
@media (max-width: 1023px) {
  .lc-app-signals {
    padding: 8px 20px;
  }
  .lc-app-main {
    padding: 18px 20px 30px;
  }
}
@media (max-width: 767px) {
  .lc-app-shell {
    flex-direction: column;
  }
  .lc-app-signals {
    padding: 8px 14px;
    gap: 8px;
  }
  .lc-app-main {
    padding: 14px 14px 24px;
  }
}
`;

const ASSETS = {
  wordmarkLight: new URL("../../assets/identity/lexcarb-identity-v1.0/lexcarb-wordmark.svg", import.meta.url).href,
  wordmarkDark: new URL("../../assets/identity/lexcarb-identity-v1.0/lexcarb-wordmark-white.svg", import.meta.url).href,
  markLight: new URL("../../assets/identity/lexcarb-identity-v1.0/lexcarb-mark.svg", import.meta.url).href,
  markDark: new URL("../../assets/identity/lexcarb-identity-v1.0/lexcarb-mark-white.svg", import.meta.url).href,
} as const;

const SIGN_OUT_AUDIT_LIMIT_MS = 3_000;

type Tab = "edr" | "calculation" | "declaration" | "filing" | "audit" | "governance" | "export" | "import";

type DemoRuntimeOperationalState =
  | "IDLE"
  | "LOADING_DEMO"
  | "LOAD_SUCCESS"
  | "LOAD_ERROR"
  | "RESETTING"
  | "RESET_SUCCESS"
  | "RESET_ERROR"
  | "UNAUTHENTICATED";

const PIPELINE_STAGES: readonly Tab[] = ["import", "calculation", "declaration", "filing", "audit", "export"] as const;

export interface WorkspaceSnapshot {
  readonly edrCount: number;
  readonly calculationRunCount: number;
  readonly declarationCount: number;
  readonly filingOutputCount: number;
}

export function isWorkspaceEmpty(snapshot: WorkspaceSnapshot): boolean {
  return snapshot.edrCount === 0
    && snapshot.calculationRunCount === 0
    && snapshot.declarationCount === 0
    && snapshot.filingOutputCount === 0;
}

function toWorkspaceSnapshot(state: DemoWorkspaceStateResponse): WorkspaceSnapshot {
  return {
    edrCount: state.stream_counts.emissions_data_records,
    calculationRunCount: state.stream_counts.calculation_runs,
    declarationCount: state.stream_counts.declarations,
    filingOutputCount: state.stream_counts.filing_outputs,
  };
}

export function App(): React.ReactElement {
  const [tab, setTab] = useState<Tab>("edr");
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [workspaceSnapshot, setWorkspaceSnapshot] = useState<WorkspaceSnapshot | null>(null);
  const [workspaceState, setWorkspaceState] = useState<DemoWorkspaceStateResponse | null>(null);
  const [isLoadingWorkspaceSnapshot, setIsLoadingWorkspaceSnapshot] = useState(true);
  const [showOnboarding, setShowOnboarding] = useState(true);
  const [runtimeState, setRuntimeState] = useState<DemoRuntimeOperationalState>("IDLE");
  const [runtimeMessage, setRuntimeMessage] = useState<string | null>(null);
  const [isLoadingDemoDataset, setIsLoadingDemoDataset] = useState(false);
  const [isResettingDemoRuntime, setIsResettingDemoRuntime] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>(() => {
    if (typeof window === "undefined") return "light";
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return stored === "dark" ? "dark" : "light";
  });
  const [declarationCalculationId, setDeclarationCalculationId] = useState<string | null>(null);
  const api = useApi();
  const signingOut = useRef(false);

  // The audit endpoint needs the live session, so the event goes first. Sign-out follows whatever its outcome.
  const handleSignOut = async (): Promise<void> => {
    const client = getSupabaseAuthClient();
    if (!client || signingOut.current) return;
    signingOut.current = true;
    try {
      await emitAuthEvent({ event_type: "SIGN_OUT", source: "frontend" }, SIGN_OUT_AUDIT_LIMIT_MS);
      await client.auth.signOut({ scope: "local" });
    } catch {
      // The session stays visible, so the user can try again.
    } finally {
      signingOut.current = false;
    }
  };

  const pipelineStep = PIPELINE_STAGES.includes(tab) ? tab : null;
  const themeAssets = theme === "dark"
    ? { wordmark: ASSETS.wordmarkDark, mark: ASSETS.markDark }
    : { wordmark: ASSETS.wordmarkLight, mark: ASSETS.markLight };

  const applyOperationalError = React.useCallback((
    fallbackState: "LOAD_ERROR" | "RESET_ERROR",
    fallbackMessage: string,
    error: unknown,
  ): void => {
    if (error instanceof ApiClientError && error.code === "UNAUTHENTICATED") {
      setRuntimeState("UNAUTHENTICATED");
      setRuntimeMessage("Authentication required.");
      return;
    }

    setRuntimeState(fallbackState);
    setRuntimeMessage(fallbackMessage);
  }, []);

  const loadWorkspaceState = React.useCallback(async (): Promise<DemoWorkspaceStateResponse> => {
    setIsLoadingWorkspaceSnapshot(true);
    try {
      const next = await api.getDemoWorkspaceState();
      setWorkspaceState(next);
      setWorkspaceSnapshot(toWorkspaceSnapshot(next));
      persistDemoRuntimeContextId(next.current_context_id);
      return next;
    } catch (error) {
      applyOperationalError("LOAD_ERROR", "Unable to load workspace state.", error);
      throw error;
    } finally {
      setIsLoadingWorkspaceSnapshot(false);
    }
  }, [api, applyOperationalError]);

  useEffect(() => {
    void loadWorkspaceState();
  }, [loadWorkspaceState]);

  useEffect(() => {
    if (!workspaceState) {
      return;
    }

    if (workspaceState.runtime_status !== "EMPTY") {
      setShowOnboarding(false);
    }
  }, [workspaceState]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.dataset["theme"] = theme;
    document.documentElement.style.colorScheme = theme;

    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Local persistence is best-effort only.
    }

    let icon = document.querySelector('link[rel="icon"]') as HTMLLinkElement | null;
    if (!icon) {
      icon = document.createElement("link");
      icon.rel = "icon";
      document.head.appendChild(icon);
    }
    icon.type = "image/svg+xml";
    icon.href = themeAssets.mark;
  }, [theme, themeAssets.mark]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.innerWidth > 767) return;
    if (typeof document === "undefined") return;

    const previousBodyOverflow = document.body.style.overflow;
    const previousHtmlOverflow = document.documentElement.style.overflow;
    if (mobileSidebarOpen) {
      document.body.style.overflow = "hidden";
      document.documentElement.style.overflow = "hidden";
    } else {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousHtmlOverflow;
    }

    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousHtmlOverflow;
    };
  }, [mobileSidebarOpen]);

  const tabs: { key: Tab; label: string }[] = [
    { key: "import", label: "Import" },
    { key: "edr", label: "EDR" },
    { key: "calculation", label: "Calculation" },
    { key: "declaration", label: "Declaration" },
    { key: "filing", label: "Filing" },
    { key: "audit", label: "Audit Package" },
    { key: "governance", label: "Governance" },
    { key: "export", label: "Export" },
  ];

  const handleTabChange = (nextTab: Tab): void => {
    setShowOnboarding(false);
    setTab(nextTab);
    setMobileSidebarOpen(false);
  };

  const workspaceHasNoData = workspaceState !== null && workspaceState.runtime_status === "EMPTY";
  const shouldShowOnboarding = showOnboarding && workspaceHasNoData;

  const handleOnboardingImportJson = (): void => {
    setShowOnboarding(false);
    handleTabChange("import");
  };

  const handleOnboardingLoadDemoDataset = async (): Promise<void> => {
    if (isLoadingDemoDataset || isResettingDemoRuntime) {
      return;
    }

    setIsLoadingDemoDataset(true);
    setRuntimeState("LOADING_DEMO");
    setRuntimeMessage(null);

    try {
      await api.runDemoLoadAtomic();
      const refreshed = await loadWorkspaceState();
      if (refreshed.runtime_status === "EMPTY") {
        setRuntimeState("LOAD_ERROR");
        setRuntimeMessage("Workspace state did not update.");
        return;
      }

      setShowOnboarding(false);
      setTab("edr");
      setRuntimeState("LOAD_SUCCESS");
      setRuntimeMessage("Demo dataset loaded.");
    } catch (error) {
      if (error instanceof ApiClientError && error.code === "DUPLICATE_RECORD_ID") {
        setRuntimeState("LOAD_ERROR");
        setRuntimeMessage("Demo dataset already loaded for current context.");
      } else {
        applyOperationalError("LOAD_ERROR", "Unable to load demo dataset.", error);
      }
    } finally {
      setIsLoadingDemoDataset(false);
    }
  };

  const handleDemoResetRuntime = async (): Promise<void> => {
    if (isLoadingDemoDataset || isResettingDemoRuntime) {
      return;
    }

    setIsResettingDemoRuntime(true);
    setRuntimeState("RESETTING");
    setRuntimeMessage(null);

    clearDemoRuntimeClientState();

    try {
      await api.runDemoResetRuntime();
      const refreshed = await loadWorkspaceState();
      if (refreshed.runtime_status !== "EMPTY") {
        setRuntimeState("RESET_ERROR");
        setRuntimeMessage("Workspace reset state is not empty.");
        return;
      }

      setShowOnboarding(true);
      setTab("edr");
      setDeclarationCalculationId(null);
      setRuntimeState("RESET_SUCCESS");
      setRuntimeMessage("Demo runtime reset.");
    } catch (error) {
      applyOperationalError("RESET_ERROR", "Unable to reset demo runtime.", error);
    } finally {
      setIsResettingDemoRuntime(false);
    }
  };

  const resetDemoLabel = isResettingDemoRuntime ? "Resetting Demo" : "Reset Demo";
  const disableDemoReset = isLoadingWorkspaceSnapshot || isLoadingDemoDataset || isResettingDemoRuntime;

  return React.createElement("div", {
    className: `lc-app-shell${mobileSidebarOpen ? " is-mobile-sidebar-open" : ""}`,
    style: {
      display: "flex",
      alignItems: "stretch",
      minWidth: 0,
      ...themeVariables[theme],
      fontFamily: typography.fontFamily.sans,
      color: colors.ink,
      minHeight: "100vh",
      background: "var(--lc-page)",
      colorScheme: theme,
      overflowX: "clip",
    } as React.CSSProperties,
  },
    React.createElement("style", null, APP_RESPONSIVE_CSS),
    React.createElement(Sidebar, {
      theme,
      markSrc: themeAssets.mark,
      wordmarkSrc: themeAssets.wordmark,
      tabs,
      activeTab: tab,
      onTabChange: handleTabChange,
      mobileOpen: mobileSidebarOpen,
      onCloseMobile: () => setMobileSidebarOpen(false),
    }),
    React.createElement("div", {
      className: "lc-app-content",
      style: {
        flex: 1,
        display: "flex",
        flexDirection: "column",
        minHeight: "100vh",
        minWidth: 0,
        background: "var(--lc-page)",
      } as React.CSSProperties,
    },
      React.createElement(Header, {
        theme,
        onToggleTheme: () => setTheme((prev) => (prev === "dark" ? "light" : "dark")),
        wordmarkSrc: themeAssets.wordmark,
        onDemoReset: () => void handleDemoResetRuntime(),
        mobileSidebarOpen,
        onToggleMobileSidebar: () => setMobileSidebarOpen((prev) => !prev),
        onSignOut: handleSignOut,
        demoResetLabel: resetDemoLabel,
        disableDemoReset,
      }),
      React.createElement("div", {
        className: "lc-app-signals",
        style: {
          display: "flex",
          gap: "10px",
          background: colors.paper2,
          borderBottom: `1px solid ${colors.line}`,
          fontFamily: typography.fontFamily.mono,
          fontSize: "9px",
          color: colors.inkFaint,
          textTransform: "uppercase" as const,
          letterSpacing: typography.letterSpacing.widest,
          flexWrap: "wrap" as const,
        } as React.CSSProperties,
      },
        React.createElement("span", { style: { padding: "3px 8px", borderRadius: "999px", border: `1px solid ${colors.line}`, background: colors.paper } as React.CSSProperties }, "APPEND-ONLY"),
        React.createElement("span", { style: { padding: "3px 8px", borderRadius: "999px", border: `1px solid ${colors.line}`, background: colors.paper } as React.CSSProperties }, "SOURCE → OUTPUT"),
        React.createElement("span", { style: { padding: "3px 8px", borderRadius: "999px", border: `1px solid ${colors.line}`, background: colors.paper } as React.CSSProperties }, "DETERMINISTIC"),
        React.createElement("span", { style: { padding: "3px 8px", borderRadius: "999px", border: `1px solid ${colors.line}`, background: colors.paper } as React.CSSProperties }, "REFERENCED"),
        runtimeState.endsWith("_ERROR") && React.createElement("span", { style: { padding: "3px 8px", borderRadius: "999px", border: `1px solid ${colors.ink}`, background: colors.paper2, color: colors.ink } as React.CSSProperties }, runtimeMessage ?? runtimeState),
        runtimeState === "UNAUTHENTICATED" && React.createElement("span", { style: { padding: "3px 8px", borderRadius: "999px", border: `1px solid ${colors.ink}`, background: colors.paper2, color: colors.ink } as React.CSSProperties }, "Authentication required"),
      ),
      React.createElement("main", {
        className: "lc-app-main",
        style: {
          flex: 1,
          maxWidth: `${CONTENT_MAX_WIDTH}px`,
          width: "100%",
          margin: "0 auto",
          minWidth: 0,
          boxSizing: "border-box",
        } as React.CSSProperties,
      },
        isLoadingWorkspaceSnapshot
          ? React.createElement("div", {
            style: {
              fontFamily: typography.fontFamily.mono,
              fontSize: typography.fontSize.sm,
              color: colors.inkMute,
            } as React.CSSProperties,
          }, "Loading workspace state.")
          : shouldShowOnboarding
            ? React.createElement(EmptyState, {
              onImportJson: handleOnboardingImportJson,
              onLoadDemoDataset: () => void handleOnboardingLoadDemoDataset(),
              isLoadingDemo: isLoadingDemoDataset,
              runtimeState,
              runtimeMessage,
              disableActions: isResettingDemoRuntime,
            })
            : React.createElement(React.Fragment, null,
              pipelineStep && React.createElement(PipelineStepIndicator, { currentStep: pipelineStep }),
              React.createElement("div", {
                style: {
                  display: "flex",
                  flexDirection: "column",
                  gap: "20px",
                } as React.CSSProperties,
              },
                tab === "edr" && React.createElement(EDRForm, null),
                tab === "edr" && React.createElement(EDRViewer, null),
                tab === "calculation" && React.createElement(CalculationRunViewer, {
                  onNavigateToDeclaration: (calculationId: string) => {
                    setDeclarationCalculationId(calculationId);
                    setTab("declaration");
                  },
                }),
                tab === "declaration" && React.createElement(DeclarationViewer, { preselectedCalculationId: declarationCalculationId }),
                tab === "filing" && React.createElement(FilingOutputViewer, { onNavigateToAudit: () => setTab("audit") }),
                tab === "audit" && React.createElement(AuditPackageViewer, null),
                tab === "governance" && React.createElement(GovernanceRecorder, null),
                tab === "export" && React.createElement(ExportPanel, null),
                tab === "import" && React.createElement(ImportWizard, null),
              ),
            ),
      ),
    ),
  );
}
