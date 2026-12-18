// Next.js's router has no equivalent of react-router's `navigate(to, { state })`.
// Pages that used to hand off an in-memory object (e.g. an unsaved invoice draft)
// via router state now stash it here, keyed by the id used in the destination URL,
// and the destination page reads it once (falling back to a server fetch otherwise).
const PREFIX = "navstate:";
// The first read is cached for a moment so React's double-invoked effects in
// development (and a re-render right after) see the same value.
const recent = new Map();

export function setNavState(id, data) {
  if (!id) return;
  try {
    sessionStorage.setItem(`${PREFIX}${id}`, JSON.stringify(data));
  } catch {
    /* ignore storage errors */
  }
}

export function getNavState(id) {
  if (!id) return null;
  if (recent.has(id)) return recent.get(id);
  try {
    const raw = sessionStorage.getItem(`${PREFIX}${id}`);
    if (!raw) return null;
    sessionStorage.removeItem(`${PREFIX}${id}`);
    const data = JSON.parse(raw);
    recent.set(id, data);
    setTimeout(() => recent.delete(id), 1500);
    return data;
  } catch {
    return null;
  }
}
