import { useState, useEffect } from "react";

type Listener = (isAdmin: boolean) => void;
const listeners: Listener[] = [];

function readToken(): string {
  try { return sessionStorage.getItem("_at") ?? ""; } catch { return ""; }
}

let _token = readToken();
let _isAdmin = _token.length > 0;

export function setAdminToken(token: string | null) {
  try {
    if (token) { sessionStorage.setItem("_at", token); _token = token; _isAdmin = true; }
    else { sessionStorage.removeItem("_at"); _token = ""; _isAdmin = false; }
  } catch {}
  listeners.forEach(l => l(_isAdmin));
}

export function getAdminToken(): string { return _token; }
export function getIsAdmin(): boolean { return _isAdmin; }

export function useIsAdmin(): boolean {
  const [isAdmin, setIsAdmin] = useState(_isAdmin);
  useEffect(() => {
    listeners.push(setIsAdmin);
    return () => { const i = listeners.indexOf(setIsAdmin); if (i > -1) listeners.splice(i, 1); };
  }, []);
  return isAdmin;
}
