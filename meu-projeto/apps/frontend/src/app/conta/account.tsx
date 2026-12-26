"use client";

import { useEffect, useState } from "react";
import { getMe, logout, type User } from "@/lib/auth-api";
import { toFormErrors } from "@/lib/form-errors";

/**
 * Mostra os dados de quem entrou, ou leva para o login. Quem protege os dados é a API, que só
 * responde com a sessão válida: esta tela não tem nada de ninguém antes disso.
 */
export function Account() {
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState<string>();
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    let active = true;
    getMe().then(
      (me) => {
        if (!active) return;
        if (me) setUser(me);
        else window.location.replace("/login");
      },
      (reason: unknown) => active && setError(toFormErrors(reason).form),
    );

    // Ao voltar, o navegador pode mostrar a página como estava, mesmo depois de sair.
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) window.location.reload();
    };
    window.addEventListener("pageshow", onPageShow);
    return () => {
      active = false;
      window.removeEventListener("pageshow", onPageShow);
    };
  }, []);

  async function handleLogout() {
    setError(undefined);
    setLeaving(true);
    try {
      await logout();
      // Recarrega de propósito, para não sobrar nada desta conta na memória da página.
      window.location.replace("/login");
    } catch (reason) {
      setError(toFormErrors(reason).form);
      setLeaving(false);
    }
  }

  return (
    <div className="mt-8">
      {error && (
        <p role="alert" className="mb-5 text-red-700 dark:text-red-400">
          {error}
        </p>
      )}
      {!user && !error && (
        <p className="text-zinc-600 dark:text-zinc-400">Carregando...</p>
      )}
      {user && (
        <>
          <dl className="space-y-4">
            <Item label="Nome" value={user.name} />
            <Item label="E-mail" value={user.email} />
          </dl>
          <button
            type="button"
            onClick={handleLogout}
            disabled={leaving}
            className="mt-8 w-full rounded-md border border-zinc-400 px-4 py-2.5 font-medium hover:bg-zinc-100 disabled:opacity-60 dark:border-zinc-600 dark:hover:bg-zinc-900"
          >
            {leaving ? "Saindo..." : "Sair"}
          </button>
        </>
      )}
    </div>
  );
}

function Item({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-sm text-zinc-600 dark:text-zinc-400">{label}</dt>
      <dd className="mt-0.5 font-medium break-words">{value}</dd>
    </div>
  );
}
