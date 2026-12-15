import { ConvexError } from "convex/values";

// One shape for every expected failure: { code, message }.
// The UI switches on `code`; the message is safe to show to users.
export function fail(code: string, message: string): never {
  throw new ConvexError({ code, message });
}
