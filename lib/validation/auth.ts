import { z } from "zod";

export const authModeSchema = z.enum(["login", "signup", "magic"]);
export type AuthMode = z.infer<typeof authModeSchema>;

export const authEmailSchema = z.string().trim().max(254).pipe(z.email());
export const authPasswordSchema = z.string().min(8).max(256);

const credential = z.string().min(1).max(2048);
export const authCallbackSchema = z
  .strictObject({ code: credential })
  .or(
    z.strictObject({
      token_hash: credential,
      type: z.enum(["email", "signup", "magiclink"]),
    }),
  );
