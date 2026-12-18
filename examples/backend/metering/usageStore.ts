export type UsageStore = {
  remaining(userId: string): Promise<number>;
  consume(userId: string, amount?: number): Promise<boolean>;
  restore(userId: string, amount?: number): Promise<void>;
};

export function createMemoryUsageStore(
  initial: Record<string, number> = {}
): UsageStore {
  const balances = new Map<string, number>(
    Object.entries(initial).map(([userId, value]) => [
      userId,
      Math.max(0, Math.floor(value)),
    ])
  );

  return {
    async remaining(userId: string) {
      return balances.get(userId) ?? 0;
    },
    async consume(userId: string, amount = 1) {
      const n = Math.max(1, Math.floor(amount));
      const current = balances.get(userId) ?? 0;
      if (current < n) return false;
      balances.set(userId, current - n);
      return true;
    },
    async restore(userId: string, amount = 1) {
      const n = Math.max(1, Math.floor(amount));
      balances.set(userId, (balances.get(userId) ?? 0) + n);
    },
  };
}
