// Shows whether the screen is getting live updates. While the connection is down it offers
// a Refresh button, so the person is never stuck with an old list.
export default function LiveStatus({ live, onRefresh }) {
  return (
    <p className="livestatus">
      {live ? (
        <span className="livestatus__on">● Live</span>
      ) : (
        <>
          <span className="livestatus__off">Reconnecting…</span>
          {onRefresh && (
            <button type="button" className="btn btn--ghost btn--small" onClick={onRefresh}>
              Refresh
            </button>
          )}
        </>
      )}
    </p>
  );
}
