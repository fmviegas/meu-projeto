/**
 * Convenção de campo opcional: só a RequiredRule reprova um valor vazio.
 * Todas as outras regras aprovam null, undefined e texto em branco, então
 * `[new EmailRule()]` quer dizer "opcional, mas válido se vier" e
 * `[new RequiredRule(), new EmailRule()]` quer dizer "obrigatório e válido".
 */
export function isEmpty(value: unknown): boolean {
  return value === null || value === undefined || (typeof value === 'string' && value.trim() === '');
}
