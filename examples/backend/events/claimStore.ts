export type ClaimStore = {
  claim(eventId: string): Promise<boolean>;
  release(eventId: string): Promise<void>;
};

/** In-memory claim set used by the public example. Production uses a durable store. */
export function createMemoryClaimStore(): ClaimStore {
  const claimed = new Set<string>();

  return {
    async claim(eventId: string) {
      const id = eventId.trim();
      if (!id || claimed.has(id)) return false;
      claimed.add(id);
      return true;
    },
    async release(eventId: string) {
      claimed.delete(eventId.trim());
    },
  };
}
