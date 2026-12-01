export type MessageTree = { [key: string]: string | MessageTree };

/** Deep-merges `over` onto `base`; keys missing from `over` keep the `base` value. */
export function mergeMessages<T extends MessageTree>(base: T, over: MessageTree): T {
  const out: MessageTree = { ...base };
  for (const [key, value] of Object.entries(over)) {
    const prev = out[key];
    out[key] =
      typeof value === "object" && value !== null && typeof prev === "object" && prev !== null
        ? mergeMessages(prev, value)
        : value;
  }
  return out as T;
}
