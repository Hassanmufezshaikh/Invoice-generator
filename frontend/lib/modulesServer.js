import { API_BASE } from "@/lib/api";
import { MODULE_DEFAULTS } from "@/lib/moduleDefaults";

// For server components (public pages, sitemap): the module switches, cached
// for a minute. If the API can't be reached (e.g. during `next build`), the
// defaults apply until the next refresh.
export async function getModulesServer() {
  try {
    const res = await fetch(`${API_BASE}/api/modules`, { next: { revalidate: 60 } });
    const json = await res.json();
    return { ...MODULE_DEFAULTS, ...(json?.data?.modules || {}) };
  } catch {
    return { ...MODULE_DEFAULTS };
  }
}
