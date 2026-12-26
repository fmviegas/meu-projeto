import type { Metadata } from "next";
import Link from "next/link";
import { AuthPage } from "@/components/auth-page";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = {
  title: "Criar conta | Meu Projeto",
  description: "Crie sua conta",
};

export default function RegisterPage() {
  return (
    <AuthPage title="Criar conta">
      <RegisterForm />
      <p className="mt-6 text-sm text-zinc-600 dark:text-zinc-400">
        Já tem conta?{" "}
        <Link href="/login" className="font-medium text-foreground underline">
          Entrar
        </Link>
      </p>
    </AuthPage>
  );
}
