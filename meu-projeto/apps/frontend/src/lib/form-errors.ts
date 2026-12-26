import { ApiError } from "./auth-api";

export type FieldName = "name" | "email" | "password";

export interface FormErrors {
  fields: Partial<Record<FieldName, string>>;
  /** Erro que não é de um campo só. */
  form?: string;
}

const FIELD_MESSAGES: Record<FieldName, Record<string, string>> = {
  name: {
    required: "Informe seu nome.",
    "min.length": "O nome precisa de pelo menos 2 letras.",
    "max.length": "O nome pode ter até 100 caracteres.",
    "invalid.name": "Use só letras, espaços, hífen e apóstrofo.",
  },
  email: {
    required: "Informe seu e-mail.",
    "invalid.email": "Confira o e-mail. Ex.: ana@exemplo.com",
    "already.in.use": "Este e-mail já tem uma conta.",
  },
  password: {
    required: "Informe a senha.",
    "min.length": "A senha precisa de pelo menos 8 caracteres.",
    "max.length": "A senha pode ter até 128 caracteres.",
    "missing.uppercase": "Falta uma letra maiúscula.",
    "missing.lowercase": "Falta uma letra minúscula.",
    "missing.digit": "Falta um número.",
    "missing.symbol": "Falta um símbolo. Ex.: # ! @",
  },
};

const FORM_MESSAGES: Record<string, string> = {
  "user.invalid.credentials": "E-mail ou senha incorretos.",
  "too.many.requests":
    "Muitas tentativas. Espere alguns minutos e tente de novo.",
};

const UNKNOWN = "Algo deu errado. Tente de novo daqui a pouco.";
const OFFLINE = "Não foi possível falar com o servidor. Tente de novo.";

/** Troca os códigos da API por textos. Em cada campo, fica só a primeira falha. */
export function toFormErrors(error: unknown): FormErrors {
  if (!(error instanceof ApiError)) return { fields: {}, form: UNKNOWN };
  if (error.status === 0) return { fields: {}, form: OFFLINE };

  const result: FormErrors = { fields: {} };
  for (const code of error.codes) {
    const [, field, rule] =
      /^user\.(name|email|password)\.(.+)$/.exec(code) ?? [];
    if (field) {
      const name = field as FieldName;
      result.fields[name] ??= FIELD_MESSAGES[name][rule] ?? "Valor inválido.";
    } else {
      result.form ??= FORM_MESSAGES[code];
    }
  }
  if (!result.form && Object.keys(result.fields).length === 0) {
    result.form = UNKNOWN;
  }
  return result;
}
