// Attaches functions declared with `this: Class` to a class prototype as regular
// (non-enumerable) methods, so a large class can be split across files.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyFn = (this: any, ...args: any[]) => any;

/** Turns a module of `this`-typed functions into the method signatures they add. */
export type MethodsOf<T> = {
  [K in keyof T]: T[K] extends (this: never, ...args: infer A) => infer R ? (...args: A) => R : never;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function attachMethods(target: { prototype: object }, modules: Record<string, AnyFn | unknown>[]): void {
  for (const mod of modules) {
    for (const [name, fn] of Object.entries(mod)) {
      if (typeof fn !== 'function') continue;
      if (Object.prototype.hasOwnProperty.call(target.prototype, name)) {
        throw new Error(`attachMethods: ${name} is already defined`);
      }
      Object.defineProperty(target.prototype, name, { value: fn, writable: true, configurable: true, enumerable: false });
    }
  }
}
