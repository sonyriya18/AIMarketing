// Responsys inside the platform window, like Eloqua, Unity and Infinity. The unmodified Responsys
// app is shown in a frame under the platform header; it signs in through the platform (single
// sign-on), which checks the company's Responsys subscription.
import React, { useEffect, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import { api } from "./api";
import { Button, ErrorBox } from "./ui";
import { ClientMark, DocsLink, useLogoData } from "./Brand";
import { product, type ProductId, type Session } from "../shared/catalog";

export interface ResponsysStatus {
  state: string;
  message: string;
  signIn: string;
  ai: string;
  opens: string;
}

export function useResponsysStatus(enabled: boolean) {
  const [status, setStatus] = useState<ResponsysStatus | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    api<ResponsysStatus>("/responsys/status")
      .then((s) => live && setStatus(s))
      .catch(() => live && setStatus(null));
    return () => {
      live = false;
    };
  }, [enabled]);
  return status;
}

const STATE_LABEL: Record<string, string> = {
  running: "Running",
  starting: "Starting…",
  stopped: "Stopped (see the reason when opening)",
  missing: "Not set up yet",
  not_configured: "Not set up",
  external: "Company address",
};
export const responsysState = (s: ResponsysStatus | null) =>
  s ? STATE_LABEL[s.state] || s.state : "Checking…";

export function ResponsysFrame({
  session,
  onSwitch,
}: {
  session: Session;
  onSwitch: (id: ProductId) => void;
}) {
  const [url, setUrl] = useState(""),
    [n, setN] = useState(0),
    [error, setError] = useState<unknown>(null),
    [blocked, setBlocked] = useState("");
  const b = session.workspace?.brand;
  // Sent as image data: the platform's own files are not shared with other sites.
  const logoData = useLogoData(b?.logos?.onDark || b?.logos?.primary);
  const frameWin = useRef<Window | null>(null);
  // Kept in a ref so the message listener always sends the latest logo.
  const brandMsg = useRef<{
    logo: string;
    onDark: boolean;
    name: string;
  } | null>(null);
  brandMsg.current = logoData
    ? {
        logo: logoData,
        onDark: !!b?.logos?.onDark,
        name: b?.displayName || session.workspace?.name || "",
      }
    : null;
  const sendBrand = () => {
    if (!frameWin.current || !url || !brandMsg.current) return;
    frameWin.current.postMessage(
      { source: "platform", ...brandMsg.current },
      new URL(url).origin,
    );
  };
  useEffect(sendBrand, [logoData, url]);
  // Responsys tells the platform when it could not keep its sign-in inside this page.
  useEffect(() => {
    if (!url) return;
    const from = new URL(url).origin;
    const on = (e: MessageEvent) => {
      if (e.origin !== from || e.data?.source !== "responsys") return;
      const st = String(e.data.state || "");
      if (st === "ready") {
        // Responsys shows the chosen client's logo in its own bar, in place of its Oracle mark.
        frameWin.current = e.source as Window | null;
        sendBrand();
        return;
      }
      if (st === "signed-in") setBlocked("");
      else if (st === "no-session" || st.startsWith("signin-error"))
        setBlocked(st);
    };
    window.addEventListener("message", on);
    return () => window.removeEventListener("message", on);
  }, [url]);
  useEffect(() => {
    let live = true;
    setError(null);
    api("/responsys")
      .then((r) => live && setUrl(r.url))
      .catch((e) => live && setError(e));
    return () => {
      live = false;
    };
  }, [n]);
  return (
    <>
      <div className="application-nav">
        <ClientMark
          brand={session.workspace?.brand}
          name={session.workspace?.name || ""}
        />
        <div className="app-picker">
          <select
            aria-label="Application"
            value="responsys"
            onChange={(e) => onSwitch(e.target.value as ProductId)}
          >
            {session.products.map((id) => (
              <option key={id} value={id}>
                {product(id).name}
              </option>
            ))}
          </select>
        </div>
        <nav
          className="context-actions responsys-tools"
          aria-label="Responsys tools"
        >
          <Button onClick={() => setN((x) => x + 1)}>
            <RefreshCw size={15} /> Reload Responsys
          </Button>
          <DocsLink app="responsys" />
        </nav>
      </div>
      <ErrorBox error={error} />
      {blocked && url && (
        <div className="notice responsys-blocked" role="alert">
          <b>Responsys could not stay signed in inside this page.</b>{" "}
          {blocked === "no-session"
            ? "Your browser blocks its sign-in cookie inside the platform (common on company laptops). Open it in its own tab: you go straight to your account, signed in."
            : "The sign-in was refused. Open it in its own tab, or ask your administrator to check your access to Responsys."}
          <div className="button-row">
            <Button
              primary
              onClick={() => window.open(url, "_blank", "noopener")}
            >
              Open Responsys in a new tab
            </Button>
            <Button
              onClick={() => {
                setBlocked("");
                setN((x) => x + 1);
              }}
            >
              Try again here
            </Button>
          </div>
        </div>
      )}
      {url && (
        <iframe
          key={n}
          className="responsys-frame"
          title="Oracle Responsys"
          src={url}
          allow="clipboard-write"
        />
      )}
    </>
  );
}
