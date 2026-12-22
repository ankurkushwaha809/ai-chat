// In-memory cache of File objects for the current browser session.
// Enables Regenerate and Edit Prompt to re-send uploaded PDFs/images
// instead of silently dropping the attachment.
const fileCache = new Map();

const makeKey = (conversationId, messageIndex) =>
  `${conversationId}:${messageIndex}`;

export const saveAttachmentFile = (conversationId, messageIndex, file) => {
  if (!conversationId || typeof messageIndex !== "number" || !file) return;
  fileCache.set(makeKey(conversationId, messageIndex), file);
};

export const getAttachmentFile = (conversationId, messageIndex) => {
  if (!conversationId || typeof messageIndex !== "number") return null;
  return fileCache.get(makeKey(conversationId, messageIndex)) || null;
};

export const clearAttachmentFilesFrom = (conversationId, fromIndex) => {
  if (!conversationId || typeof fromIndex !== "number") return;
  const prefix = `${conversationId}:`;
  for (const key of fileCache.keys()) {
    if (!key.startsWith(prefix)) continue;
    const idx = Number(key.slice(prefix.length));
    if (Number.isFinite(idx) && idx >= fromIndex) {
      fileCache.delete(key);
    }
  }
};
