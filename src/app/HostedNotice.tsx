const source = "https://github.com/EloiRamos/lexcarb-cbam/tree/v0.9.0";

export function HostedNotice({ env = import.meta.env as unknown as Record<string, unknown> }: { readonly env?: Record<string, unknown> }) {
  const {
    VITE_DEMO_EMAIL: email,
    VITE_DEMO_PASSWORD: password,
    VITE_DEMO_WALKTHROUGH_URL: walkthrough,
  } = env;
  if (typeof email !== "string" || !email || typeof password !== "string" || !password) return null;

  return (
    <aside aria-label="Hosted demo" style={{
      padding: "0.65rem 1rem",
      background: "#eef4ec",
      color: "#1d3326",
      font: "0.875rem system-ui, sans-serif",
      overflowWrap: "anywhere",
    }}>
      <strong>Synthetic data · Read-only records</strong>
      {" · Sign in with "}<code>{email}</code>{" and "}<code>{password}</code>
      {" · "}<a href={source}>Source code (AGPL-3.0-only)</a>
      {" · This free service may pause."}
      {typeof walkthrough === "string" && walkthrough && <> <a href={walkthrough}>Watch the walkthrough</a>.</>}
    </aside>
  );
}
