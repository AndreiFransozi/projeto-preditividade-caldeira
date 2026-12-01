import { z } from "zod";

export const passwordResetSchema = z
  .object({
    password: z
      .string()
      .min(12, "A senha deve ter pelo menos 12 caracteres.")
      .regex(/\p{L}/u, "A senha deve conter pelo menos uma letra.")
      .regex(/[0-9]/, "A senha deve conter pelo menos um número."),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "As senhas não coincidem.",
  });

export type PasswordResetInput = z.infer<typeof passwordResetSchema>;
