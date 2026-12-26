"use client";

import { AuthForm } from "@/components/auth-form";
import { login, register } from "@/lib/auth-api";

export function RegisterForm() {
  return (
    <AuthForm
      fields={[
        { name: "name", label: "Nome", type: "text", autoComplete: "name" },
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
          autoComplete: "new-password",
          hint: "Pelo menos 8 caracteres, com letra maiúscula, letra minúscula, número e símbolo.",
        },
      ]}
      submitLabel="Criar conta"
      pendingLabel="Criando conta..."
      onSubmit={async (input) => {
        await register(input);
        // A conta já existe: se entrar falhar, a pessoa entra pela tela de login.
        const next = await login(input).then(
          () => "/conta",
          () => "/login",
        );
        // Recarrega de propósito: o Next guardaria esta página, com a senha digitada.
        window.location.replace(next);
      }}
    />
  );
}
