import { useRef } from "react";

type Fn<A extends unknown[], R> = (...args: A) => R;

/** Returns a stable function identity that always calls the latest `fn`. */
export function usePersistFn<A extends unknown[], R>(fn: Fn<A, R>): Fn<A, R> {
  const fnRef = useRef(fn);
  fnRef.current = fn;
  const persisted = useRef<Fn<A, R>>(null as unknown as Fn<A, R>);
  if (!persisted.current) {
    persisted.current = function (this: unknown, ...args: A) {
      return fnRef.current.apply(this, args);
    };
  }
  return persisted.current;
}
