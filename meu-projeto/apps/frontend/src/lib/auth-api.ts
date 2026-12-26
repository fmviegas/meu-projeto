import type {
  AuthenticateUserInput,
  AuthenticateUserOutput,
  RegisterUserInput,
} from "@meu-projeto/auth";
import { API_URL } from "./api-url";

export type User = AuthenticateUserOutput;

/** A API recusou o pedido ou não respondeu (`status` 0). */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    /** Os códigos do backend, como `user.password.missing.digit`. */
    readonly codes: string[] = [],
  ) {
    super(`API: ${status} ${codes.join(", ")}`);
  }
}

export async function register(input: RegisterUserInput): Promise<void> {
  await request("/auth/register", post(input));
}

export async function login(input: AuthenticateUserInput): Promise<void> {
  await request("/auth/login", post(input));
}

export async function logout(): Promise<void> {
  await request("/auth/logout", { method: "POST" });
}

/** Quem está logado, ou `null`. */
export async function getMe(): Promise<User | null> {
  try {
    const res = await request("/auth/me");
    return (await res.json()) as User;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

function post(body: object): RequestInit {
  return {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}

async function request(path: string, init?: RequestInit): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...init,
      // Sem isto, o navegador não envia nem guarda o cookie da sessão.
      credentials: "include",
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new ApiError(0);
  }
  if (!res.ok) throw new ApiError(res.status, await readCodes(res));
  return res;
}

async function readCodes(res: Response): Promise<string[]> {
  try {
    const { errors, message } = (await res.json()) as {
      errors?: { fullCode: string }[];
      message?: string;
    };
    return errors?.map((e) => e.fullCode) ?? (message ? [message] : []);
  } catch {
    // Um proxy, por exemplo, pode responder com HTML.
    return [];
  }
}
