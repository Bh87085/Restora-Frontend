import { useCallback, useEffect, useState } from "react";
import { Navigate } from "react-router-dom";

import { apiFetch } from "../shared/api.js";
import { useAuth } from "../shared/auth/AuthContext.jsx";
import AdminNav from "./AdminNav.jsx";

const ROLE_LABEL = { waiter: "Waiter", kitchen: "Kitchen" };

// Shown right after creating an account or resetting a password. The temporary password
// lives only in this page's memory: it is never saved, and it is gone once dismissed.
function CredentialsCard({ credentials, onDismiss }) {
  const [copied, setCopied] = useState(false);
  const { staff, temporary_password: password, reason } = credentials;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`Staff ID: ${staff.staff_id}\nPassword: ${password}`);
      setCopied(true);
    } catch {
      setCopied(false); // the clipboard can be blocked; the text is still on screen
    }
  };

  return (
    <div className="card notice credentials" role="status">
      <h3>{reason === "created" ? "Account created" : "Password reset"} for {staff.full_name}</h3>
      <dl className="kv">
        <dt>Staff ID</dt><dd><code>{staff.staff_id}</code></dd>
        <dt>Temporary password</dt><dd><code>{password}</code></dd>
      </dl>
      <p className="hint">
        <strong>This is the only time the password is shown.</strong> Give both to the staff member
        in person. They must choose their own password at first login. If you lose this, use
        "Reset password" to make a new one.
      </p>
      <div className="dishform__buttons">
        <button type="button" className="btn btn--ghost btn--small" onClick={copy}>
          {copied ? "Copied" : "Copy"}
        </button>
        <button type="button" className="btn btn--primary btn--small" onClick={onDismiss}>
          I have noted it
        </button>
      </div>
    </div>
  );
}

function CreateForm({ onCreated }) {
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      onCreated(
        await apiFetch("/admin/staff", {
          method: "POST",
          body: { full_name: name.trim(), role },
        }),
      );
      setName("");
      setRole("");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="card dishform" onSubmit={submit}>
      <h3>Add a staff member</h3>
      <div className="dishform__grid">
        <label>
          Full name
          <input required maxLength={255} value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label>
          Role
          <select required value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="" disabled>Choose…</option>
            <option value="waiter">Waiter</option>
            <option value="kitchen">Kitchen</option>
          </select>
        </label>
      </div>
      {error && <p className="signin__error" role="alert">{error}</p>}
      <div className="dishform__buttons">
        <button type="submit" className="btn btn--primary btn--small" disabled={busy}>
          {busy ? "Creating…" : "Create account"}
        </button>
      </div>
    </form>
  );
}

function StaffRow({ member, busy, onRename, onToggleActive, onReset }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(member.full_name ?? "");

  const save = async (event) => {
    event.preventDefault();
    if (name.trim() === member.full_name) return setEditing(false);
    if (await onRename(member, name.trim())) setEditing(false);
  };

  return (
    <div className={`admin__row${member.is_active ? "" : " admin__row--archived"}`}>
      <code className="admin__price">{member.staff_id}</code>

      {editing ? (
        <form className="admin__name staffrename" onSubmit={save}>
          <input
            required maxLength={255} aria-label="Full name"
            value={name} onChange={(e) => setName(e.target.value)}
          />
          <button type="submit" className="btn btn--primary btn--small" disabled={busy}>Save</button>
          <button
            type="button" className="btn btn--ghost btn--small"
            onClick={() => { setName(member.full_name ?? ""); setEditing(false); }}
          >
            Cancel
          </button>
        </form>
      ) : (
        <span className="admin__name">{member.full_name}</span>
      )}

      <span className="badge">{ROLE_LABEL[member.role]}</span>
      <span className="admin__status">
        {!member.is_active ? (
          <span className="badge badge--soldout">Deactivated</span>
        ) : member.must_change_password ? (
          <span className="badge badge--warn">Temporary password</span>
        ) : (
          <span className="badge">Active</span>
        )}
      </span>

      <span className="admin__actions">
        {!editing && (
          <button type="button" className="btn btn--ghost btn--small" onClick={() => setEditing(true)}>
            Rename
          </button>
        )}
        <button
          type="button" className="btn btn--ghost btn--small" disabled={busy}
          onClick={() => onToggleActive(member)}
        >
          {member.is_active ? "Deactivate" : "Reactivate"}
        </button>
        <button
          type="button" className="btn btn--ghost btn--small" disabled={busy}
          onClick={() => onReset(member)}
        >
          Reset password
        </button>
      </span>
    </div>
  );
}

export default function AdminStaffPage() {
  const { user, loading } = useAuth();
  const [staff, setStaff] = useState([]);
  const [credentials, setCredentials] = useState(null); // the one-time password card
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [ready, setReady] = useState(false);

  const isAdmin = user?.role === "admin";

  const load = useCallback(async () => {
    try {
      setStaff(await apiFetch("/admin/staff"));
      setError("");
    } catch (e) {
      setError(e.message);
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    if (isAdmin) load();
  }, [isAdmin, load]);

  if (loading) return <section className="section"><div className="container">Loading…</div></section>;
  if (!isAdmin) return <Navigate to="/" replace />;

  // Put the row the server returned into the list (replace it, or add it if it is new).
  const upsert = (row) =>
    setStaff((all) =>
      all.some((s) => s.id === row.id) ? all.map((s) => (s.id === row.id ? row : s)) : [...all, row],
    );

  // Runs one request for one person, with a busy flag and shared error handling.
  const run = async (member, request) => {
    setBusyId(member.id);
    setError("");
    try {
      return await request();
    } catch (e) {
      setError(e.message);
      return null;
    } finally {
      setBusyId(null);
    }
  };

  const created = (data) => {
    upsert(data.staff);
    setCredentials({ ...data, reason: "created" });
  };

  const rename = async (member, fullName) => {
    const row = await run(member, () =>
      apiFetch(`/admin/staff/${member.id}`, { method: "PATCH", body: { full_name: fullName } }),
    );
    if (row) upsert(row);
    return Boolean(row);
  };

  const toggleActive = async (member) => {
    const row = await run(member, () =>
      apiFetch(`/admin/staff/${member.id}`, { method: "PATCH", body: { is_active: !member.is_active } }),
    );
    if (row) upsert(row);
  };

  const resetPassword = async (member) => {
    const ok = window.confirm(
      `Reset the password for ${member.full_name} (${member.staff_id})?\n\n` +
        "Their current password stops working and they must choose a new one.",
    );
    if (!ok) return;
    const data = await run(member, () =>
      apiFetch(`/admin/staff/${member.id}/reset-password`, { method: "POST" }),
    );
    if (data) {
      upsert(data.staff);
      setCredentials({ ...data, reason: "reset" });
    }
  };

  return (
    <section className="section">
      <div className="container">
        <AdminNav />
        <h1>Manage staff</h1>
        <p className="section__lead">
          Waiters and kitchen staff sign in with a Staff ID and password. You create the account
          and hand them the temporary password.
        </p>

        {credentials && (
          <CredentialsCard credentials={credentials} onDismiss={() => setCredentials(null)} />
        )}

        <CreateForm onCreated={created} />

        {error && <p className="signin__error" role="alert">{error}</p>}
        {!ready && <p>Loading…</p>}
        {ready && staff.length === 0 && <p>No staff yet. Add the first one above.</p>}

        <div className="admin__table">
          {staff.map((member) => (
            <StaffRow
              key={member.id}
              member={member}
              busy={busyId === member.id}
              onRename={rename}
              onToggleActive={toggleActive}
              onReset={resetPassword}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
