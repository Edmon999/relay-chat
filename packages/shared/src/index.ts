import { z } from "zod";

export const HealthResponse = z.object({
  status: z.literal("ok"),
  timestamp: z.iso.datetime(),
});

export type HealthResponse = z.infer<typeof HealthResponse>;

export const Credentials = z.object({
  username: z
    .string()
    .trim()
    .min(3)
    .max(32)
    .regex(/^[a-zA-Z0-9_]+$/),
  password: z.string().min(12).max(128),
});

export type Credentials = z.infer<typeof Credentials>;

export const UserResponse = z.object({
  id: z.string(),
  username: z.string(),
});
export type UserResponse = z.infer<typeof UserResponse>;

export const LoginRequest = z.object({
  username: z.string().trim().min(1).max(32),
  password: z.string().min(1).max(128),
});

export type LoginRequest = z.infer<typeof LoginRequest>;
