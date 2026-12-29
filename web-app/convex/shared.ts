import {
  type DataModelFromSchemaDefinition,
  type GenericMutationCtx,
  type GenericQueryCtx,
  type MutationBuilder,
  mutationGeneric,
  type QueryBuilder,
  queryGeneric,
} from "convex/server";
import schema from "./schema";

export type DataModel = DataModelFromSchemaDefinition<typeof schema>;
export type Read = GenericQueryCtx<DataModel>;
export type Write = GenericMutationCtx<DataModel>;
export const query = queryGeneric as QueryBuilder<DataModel, "public">;
export const mutation = mutationGeneric as MutationBuilder<DataModel, "public">;

// Every function is called by the Next.js server only, which proves itself with
// a shared secret. Browsers never talk to Convex directly.
export function assertServer(secret: string) {
  const expected = process.env.BACKEND_SECRET;
  if (!expected || expected.length < 24) throw new Error("BACKEND_SECRET is not set");
  let diff = secret.length ^ expected.length;
  for (let i = 0; i < expected.length; i++) diff |= (secret.charCodeAt(i) || 0) ^ expected.charCodeAt(i);
  if (diff !== 0) throw new Error("Not allowed");
}
