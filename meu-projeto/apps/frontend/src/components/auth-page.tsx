import type { ReactNode } from "react";

/** O enquadramento das telas de login, cadastro e conta. */
export function AuthPage({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto w-full max-w-sm px-6 py-16 font-sans">
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      {children}
    </main>
  );
}
