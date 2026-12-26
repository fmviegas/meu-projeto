import type { Metadata } from "next";
import Link from "next/link";
import { AuthPage } from "@/components/auth-page";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Entrar | Meu Projeto",
  description: "Entre na sua conta",
};

export default function LoginPage() {
  return (
    <AuthPage title="Entrar">
      <LoginForm />
      <p className="mt-6 text-sm text-zinc-600 dark:text-zinc-400">
        Ainda não tem conta?{" "}
        <Link
          href="/cadastro"
          className="font-medium text-foreground underline"
        >
          Criar conta
        </Link>
      </p>
    </AuthPage>
  );
}
