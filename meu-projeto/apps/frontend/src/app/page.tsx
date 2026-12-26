import { Suspense } from "react";
import Link from "next/link";
import { getModuleStatus } from "@/lib/module-status";

// Para mostrar um módulo novo, acrescente o nome dele aqui.
const MODULES = ["auth", "reports"];

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-2xl px-6 py-16 font-sans">
      <h1 className="text-3xl font-semibold tracking-tight">Meu Projeto</h1>
      <p className="mt-2 text-zinc-600 dark:text-zinc-400">
        Status dos módulos do backend
      </p>
      <p className="mt-4">
        <Link href="/conta" className="font-medium underline">
          Minha conta
        </Link>
      </p>
      <ul className="mt-8 divide-y divide-zinc-200 border-y border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
        {MODULES.map((name) => (
          <li key={name} className="py-5">
            <h2 className="font-mono font-medium">/{name}</h2>
            <Suspense
              fallback={
                <p className="mt-1 text-zinc-600 dark:text-zinc-400">
                  Consultando...
                </p>
              }
            >
              <Status name={name} />
            </Suspense>
          </li>
        ))}
      </ul>
    </main>
  );
}

async function Status({ name }: { name: string }) {
  const status = await getModuleStatus(name);

  return status.online ? (
    <p className="mt-1">
      <span className="font-medium text-green-700 dark:text-green-400">
        No ar
      </span>{" "}
      <span className="text-zinc-600 dark:text-zinc-400">{status.message}</span>
    </p>
  ) : (
    <p className="mt-1">
      <span className="font-medium text-red-700 dark:text-red-400">
        Fora do ar
      </span>{" "}
      <span className="text-zinc-600 dark:text-zinc-400">{status.reason}</span>
    </p>
  );
}
