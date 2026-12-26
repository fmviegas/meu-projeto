"use client";

import { AuthForm } from "@/components/auth-form";
import { login } from "@/lib/auth-api";

export function LoginForm() {
  return (
    <AuthForm
      fields={[
        {
          name: "email",
          label: "E-mail",
          type: "email",
          autoComplete: "email",
        },
        {
          name: "password",
          label: "Senha",
          type: "password",
          autoComplete: "current-password",
        },
      ]}
      submitLabel="Entrar"
      pendingLabel="Entrando..."
      onSubmit={async ({ email, password }) => {
        await login({ email, password });
        // Recarrega de propósito: o Next guardaria esta página, com a senha digitada.
        window.location.replace("/conta");
      }}
    />
  );
}
