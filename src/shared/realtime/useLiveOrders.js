import { useEffect, useRef, useState } from "react";

import { API_URL, ApiError, apiFetch } from "../api.js";
import { createLiveConnection } from "./liveConnection.js";

// http://host -> ws://host, https://host -> wss://host
const WS_URL = API_URL.replace(/^http/, "ws");

async function getTicket() {
  try {
    const data = await apiFetch("/realtime/ticket", { method: "POST" });
    return data.ticket;
  } catch (error) {
    // Signed out, deactivated, or still on a temporary password: no point retrying.
    if (error instanceof ApiError && (error.status === 401 || error.status === 403)) return null;
    throw error; // a network problem: the connection will retry
  }
}

/**
 * Keep a live connection while the screen is open.
 *
 * `onChange(event)` is called when an order was placed or changed, and with
 * {type: "resync"} after a reconnect. The screen should simply refetch its list.
 * Returns true while the connection is live (so a screen can show a "Live" badge).
 */
export function useLiveOrders(onChange, enabled = true) {
  const [live, setLive] = useState(false);

  // Always call the newest onChange without reconnecting every time it is re-created.
  const handler = useRef(onChange);
  useEffect(() => {
    handler.current = onChange;
  });

  useEffect(() => {
    if (!enabled) return undefined;
    const connection = createLiveConnection({
      getTicket,
      openSocket: (ticket) => new WebSocket(`${WS_URL}/ws?ticket=${encodeURIComponent(ticket)}`),
      onEvent: (event) => handler.current(event),
      onStatus: setLive,
    });
    connection.start();
    return () => connection.stop(); // leaving the screen closes the connection
  }, [enabled]);

  return live;
}
