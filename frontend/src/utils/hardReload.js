/**
 * Forces a cache-bypassing reload by clearing Cache Storage entries and
 * revalidating the current document before reloading, keeping the URL clean.
 */
export const hardReload = async () => {
  try {
    if ("caches" in window) {
      const keys = await window.caches.keys();
      await Promise.all(keys.map((key) => window.caches.delete(key)));
    }
    await fetch(window.location.href, {
      cache: "reload",
      credentials: "same-origin"
    });
  } catch {
    // Fall back to standard reload if cache revalidation fails
  }
  window.location.reload();
};
