/** Gera e confere o hash da senha. No backend, quem implementa é o `PasswordHasher` do `@nestjs/authentication` (scrypt). */
export interface PasswordHasher {
  /**
   * Tem de considerar a senha inteira, de até 128 caracteres. O bcrypt puro não serve: ele ignora
   * o que passa de 72 bytes.
   */
  hash(password: string): Promise<string>;

  /**
   * Diz se a senha é a do hash. Sem hash (usuário inexistente), devolve `false`, mas tem de levar
   * o mesmo tempo: senão, a demora da resposta revela quais e-mails têm conta.
   */
  verify(password: string, hash: string | null | undefined): Promise<boolean>;
}
