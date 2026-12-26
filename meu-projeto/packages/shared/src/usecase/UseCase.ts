/**
 * Caso de uso (application service): uma operação da aplicação, como "cadastrar usuário".
 *
 * Todo caso de uso tem um único método, `execute`, que recebe a entrada `I` e devolve uma
 * Promise da saída `O`. Quem o usa (um controller, outro caso de uso, um teste) só conhece
 * esse contrato. As dependências, como repositórios e serviços externos, entram pelo construtor.
 *
 * Erros de regra de negócio são lançados como `DomainError` (ou subclasses, como
 * `ValidationException`). No backend, o `DomainErrorFilter` os transforma na resposta HTTP certa.
 */
export interface UseCase<I, O> {
  execute(input: I): Promise<O>;
}
