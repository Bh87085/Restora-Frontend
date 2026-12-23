import { useEffect, useState } from "react";

import { apiFetch } from "../shared/api.js";
import { actorText, changeText, paymentText } from "../shared/history/timelineText.js";
import { formatTime } from "../shared/orderStatus.js";

// The story of one order: every status change (who, when, why) and every payment attempt.
// It loads once when opened. It is a record of the past, so it needs no live updates.
export default function OrderTimeline({ orderId, onClose }) {
  const [timeline, setTimeline] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false; // an answer for an old card must not appear on a new one
    apiFetch(`/admin/history/orders/${orderId}`)
      .then((data) => !cancelled && setTimeline(data))
      .catch((e) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [orderId]);

  return (
    <div className="ordercard__panel timeline">
      {error && <p className="signin__error" role="alert">{error}</p>}
      {!timeline && !error && <p className="hint">Loading history…</p>}

      {timeline && (
        <>
          <h3>Status changes</h3>
          {timeline.changes.length === 0 && <p className="hint">No changes recorded.</p>}
          <ol className="timeline__list">
            {timeline.changes.map((c, i) => (
              <li key={i}>
                <strong>{changeText(c)}</strong>
                <span className="hint"> · {actorText(c)} · {formatTime(c.at)}</span>
                {c.reason && <div className="timeline__reason">Reason: {c.reason}</div>}
              </li>
            ))}
          </ol>

          <h3>Payments</h3>
          {timeline.payments.length === 0 && <p className="hint">No payment was started.</p>}
          <ol className="timeline__list">
            {timeline.payments.map((p) => (
              <li key={p.id}>
                <strong>{paymentText(p)}</strong>
                <span className="hint">
                  {" "}· started {formatTime(p.created_at)}
                  {p.acknowledged_at && ` · seen by admin ${formatTime(p.acknowledged_at)}`}
                </span>
              </li>
            ))}
          </ol>
        </>
      )}

      <div className="ordercard__panelbtns">
        <button type="button" className="btn btn--ghost btn--small" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}
