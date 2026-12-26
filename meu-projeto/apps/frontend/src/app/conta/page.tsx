import type { Metadata } from "next";
import Link from "next/link";
import { AuthPage } from "@/components/auth-page";
import { Account } from "./account";

export const metadata: Metadata = {
  title: "Minha conta | Meu Projeto",
  description: "Os dados da sua conta",
};

export default function AccountPage() {
  return (
    <AuthPage title="Minha conta">
      <Account />
      <p className="mt-6 text-sm">
        <Link href="/" className="font-medium underline">
          Página inicial
        </Link>
      </p>
    </AuthPage>
  );
}
