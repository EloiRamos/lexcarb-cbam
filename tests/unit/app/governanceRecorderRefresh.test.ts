import { describe, expect, it, vi } from "vitest";
import { runGovernanceWriteWithRefresh } from "../../../src/app/components/GovernanceRecorder.js";

describe("GovernanceRecorder refresh after write", () => {
  it("refreshes decision list after successful decision submit", async () => {
    const writeDecision = vi.fn().mockResolvedValue({});
    const refreshDecisions = vi.fn().mockResolvedValue(undefined);
    const setStatus = vi.fn<(status: string | null) => void>();

    await runGovernanceWriteWithRefresh(
      writeDecision,
      refreshDecisions,
      setStatus,
      "DECISION STORED",
    );

    expect(writeDecision).toHaveBeenCalledTimes(1);
    expect(refreshDecisions).toHaveBeenCalledTimes(1);
    expect(setStatus).toHaveBeenNthCalledWith(1, null);
    expect(setStatus).toHaveBeenNthCalledWith(2, "DECISION STORED");
  });

  it("refreshes authorization list after successful authorization submit", async () => {
    const writeAuthorization = vi.fn().mockResolvedValue({});
    const refreshAuths = vi.fn().mockResolvedValue(undefined);
    const setStatus = vi.fn<(status: string | null) => void>();

    await runGovernanceWriteWithRefresh(
      writeAuthorization,
      refreshAuths,
      setStatus,
      "AUTHORIZATION STORED",
    );

    expect(writeAuthorization).toHaveBeenCalledTimes(1);
    expect(refreshAuths).toHaveBeenCalledTimes(1);
    expect(setStatus).toHaveBeenNthCalledWith(1, null);
    expect(setStatus).toHaveBeenNthCalledWith(2, "AUTHORIZATION STORED");
  });

  it("refreshes override list after successful override submit", async () => {
    const writeOverride = vi.fn().mockResolvedValue({});
    const refreshOverrides = vi.fn().mockResolvedValue(undefined);
    const setStatus = vi.fn<(status: string | null) => void>();

    await runGovernanceWriteWithRefresh(
      writeOverride,
      refreshOverrides,
      setStatus,
      "OVERRIDE STORED",
    );

    expect(writeOverride).toHaveBeenCalledTimes(1);
    expect(refreshOverrides).toHaveBeenCalledTimes(1);
    expect(setStatus).toHaveBeenNthCalledWith(1, null);
    expect(setStatus).toHaveBeenNthCalledWith(2, "OVERRIDE STORED");
  });

  it("does not refresh list on failed submit", async () => {
    const writeDecision = vi.fn().mockRejectedValue(new Error("write failed"));
    const refreshDecisions = vi.fn().mockResolvedValue(undefined);
    const setStatus = vi.fn<(status: string | null) => void>();

    await runGovernanceWriteWithRefresh(
      writeDecision,
      refreshDecisions,
      setStatus,
      "DECISION STORED",
    );

    expect(writeDecision).toHaveBeenCalledTimes(1);
    expect(refreshDecisions).not.toHaveBeenCalled();
    expect(setStatus).toHaveBeenNthCalledWith(1, null);
    expect(setStatus).toHaveBeenNthCalledWith(2, "REQUEST FAILED");
  });

  it("preserves existing status behavior", async () => {
    const setStatusSuccess = vi.fn<(status: string | null) => void>();
    await runGovernanceWriteWithRefresh(
      vi.fn().mockResolvedValue({}),
      vi.fn().mockRejectedValue(new Error("refresh failed")),
      setStatusSuccess,
      "AUTHORIZATION STORED",
    );
    expect(setStatusSuccess).toHaveBeenNthCalledWith(1, null);
    expect(setStatusSuccess).toHaveBeenNthCalledWith(2, "AUTHORIZATION STORED");

    const setStatusFailure = vi.fn<(status: string | null) => void>();
    await runGovernanceWriteWithRefresh(
      vi.fn().mockRejectedValue(new Error("write failed")),
      vi.fn().mockResolvedValue(undefined),
      setStatusFailure,
      "AUTHORIZATION STORED",
    );
    expect(setStatusFailure).toHaveBeenNthCalledWith(1, null);
    expect(setStatusFailure).toHaveBeenNthCalledWith(2, "REQUEST FAILED");
  });

  it("attempts refresh exactly once after successful write even when refresh rejects", async () => {
    const writeDecision = vi.fn().mockResolvedValue({});
    const refreshDecisions = vi.fn().mockRejectedValue(new Error("refresh failed"));
    const setStatus = vi.fn<(status: string | null) => void>();

    await runGovernanceWriteWithRefresh(
      writeDecision,
      refreshDecisions,
      setStatus,
      "DECISION STORED",
    );

    expect(writeDecision).toHaveBeenCalledTimes(1);
    expect(refreshDecisions).toHaveBeenCalledTimes(1);
    expect(setStatus).toHaveBeenNthCalledWith(1, null);
    expect(setStatus).toHaveBeenNthCalledWith(2, "DECISION STORED");
  });
});
