"use client";

import { useCallback, useEffect, useState } from "react";

export default function SettingsPage() {
  const [demoCount, setDemoCount] = useState<number | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const r = await fetch("/api/orders").then((r) => r.json());
    const orders = r.orders ?? [];
    setDemoCount(orders.filter((o: { isDemo: boolean }) => o.isDemo).length);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function seedDemo() {
    setBusy(true);
    await fetch("/api/demo", { method: "POST" });
    setMsg("Demo data loaded (3 demo orders).");
    setBusy(false);
    load();
  }

  async function clearDemo() {
    if (!confirm("Remove all demo data? Real data is not affected.")) return;
    setBusy(true);
    await fetch("/api/demo", { method: "DELETE" });
    setMsg("Demo data removed.");
    setBusy(false);
    load();
  }

  return (
    <div className="space-y-4 max-w-2xl">
      <h1 className="text-xl font-bold text-brand-900">Settings</h1>

      {msg && <div className="card p-3 text-sm text-brand-700">{msg}</div>}

      <div className="card p-4 sm:p-6 space-y-4">
        <h2 className="font-semibold text-brand-900">Demo Data</h2>
        <p className="text-sm text-[#5b6b65]">
          Demo orders are clearly marked and use neutral placeholder clients
          (Demo Client 1/2/3). They are <strong>not</strong> real data. You can
          load a small demo set to explore the dashboard, then remove it in one
          click at any time.
        </p>
        <div className="text-sm text-[#5b6b65]">
          Current demo orders:{" "}
          <span className="num font-bold text-brand-900">
            {demoCount === null ? "…" : demoCount}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={seedDemo} className="btn-primary" disabled={busy}>
            Load Demo Data
          </button>
          <button onClick={clearDemo} className="btn-danger" disabled={busy || !demoCount}>
            Remove Demo Data
          </button>
        </div>
      </div>

      <div className="card p-4 sm:p-6 space-y-2">
        <h2 className="font-semibold text-brand-900">Access</h2>
        <p className="text-sm text-[#5b6b65]">
          This dashboard is protected by a single team password. Change it by
          setting the <code className="bg-brand-50 px-1 rounded">APP_PASSWORD</code>{" "}
          environment variable in Vercel (Settings → Environment Variables), then
          redeploy. The database stores all data permanently.
        </p>
      </div>
    </div>
  );
}
