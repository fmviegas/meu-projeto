import { connection } from "next/server";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export type ModuleStatus =
  | { online: true; message: string }
  | { online: false; reason: string };

// Consulta GET /<nome> no backend a cada acesso, sem cache.
export async function getModuleStatus(name: string): Promise<ModuleStatus> {
  await connection();
  try {
    const res = await fetch(`${API_URL}/${name}`, {
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) {
      return { online: false, reason: `O backend respondeu com erro ${res.status}.` };
    }
    const { message } = (await res.json()) as { message: string };
    return { online: true, message };
  } catch {
    return { online: false, reason: "Não foi possível falar com o backend." };
  }
}
