import { ZodError } from "zod";
import { z } from "zod";

export function parseRequestBody(schema, body) {
  try {
    return schema.parse(body);
  } catch (error) {
    if (error instanceof ZodError) {
      const validationError = new Error(
        error.issues[0]?.message || "Invalid request body.",
      );
      validationError.statusCode = 400;
      throw validationError;
    }

    throw error;
  }
}

const emailSchema = z
  .string({ error: "Email is required." })
  .trim()
  .toLowerCase()
  .email("Please provide a valid email.");

const passwordSchema = z
  .string({ error: "Password is required." })
  .min(6, "Password must be at least 6 characters.");

export const signupSchema = z.object({
  name: z.string().trim().min(1),
  email: emailSchema,
  password: passwordSchema,
});

export const signinSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});
