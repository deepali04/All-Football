type Listener<T> = (payload: T) => void;

/**
 * Lightweight, strongly-typed PubSub implementing AsyncIterableIterator for graphql-ws subscriptions.
 * Zero external dependencies and deterministic cleanup when clients disconnect.
 */
export class TypedPubSub<TEvents extends { [K in keyof TEvents]: unknown }> {
  private readonly listeners = new Map<keyof TEvents, Set<Listener<unknown>>>();

  publish<K extends keyof TEvents>(topic: K, payload: TEvents[K]): void {
    const set = this.listeners.get(topic);
    if (!set || set.size === 0) return;
    for (const listener of set) {
      listener(payload);
    }
  }

  subscribe<K extends keyof TEvents>(
    topic: K,
    filter?: (payload: TEvents[K]) => boolean,
  ): AsyncIterableIterator<TEvents[K]> {
    const queue: TEvents[K][] = [];
    const resolvers: Array<(result: IteratorResult<TEvents[K]>) => void> = [];
    let closed = false;

    const listener: Listener<unknown> = (raw) => {
      if (closed) return;
      const payload = raw as TEvents[K];
      if (filter && !filter(payload)) return;

      const resolve = resolvers.shift();
      if (resolve) {
        resolve({ value: payload, done: false });
      } else {
        queue.push(payload);
      }
    };

    let set = this.listeners.get(topic);
    if (!set) {
      set = new Set();
      this.listeners.set(topic, set);
    }
    set.add(listener);

    const cleanup = () => {
      if (closed) return;
      closed = true;
      set?.delete(listener);
      while (resolvers.length > 0) {
        const resolve = resolvers.shift();
        resolve?.({ value: undefined as unknown as TEvents[K], done: true });
      }
      queue.length = 0;
    };

    return {
      [Symbol.asyncIterator]() {
        return this;
      },
      next(): Promise<IteratorResult<TEvents[K]>> {
        if (queue.length > 0) {
          const value = queue.shift() as TEvents[K];
          return Promise.resolve({ value, done: false });
        }
        if (closed) {
          return Promise.resolve({ value: undefined as unknown as TEvents[K], done: true });
        }
        return new Promise<IteratorResult<TEvents[K]>>((resolve) => {
          resolvers.push(resolve);
        });
      },
      return(): Promise<IteratorResult<TEvents[K]>> {
        cleanup();
        return Promise.resolve({ value: undefined as unknown as TEvents[K], done: true });
      },
      throw(err?: unknown): Promise<IteratorResult<TEvents[K]>> {
        cleanup();
        return Promise.reject(err);
      },
    };
  }
}
