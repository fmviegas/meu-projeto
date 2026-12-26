/** Gera o hash da senha. A implementação (Argon2, scrypt...) fica no backend. */
export interface PasswordHasher {
  /**
   * Tem de considerar a senha inteira, de até 128 caracteres. O bcrypt puro não serve: ele ignora
   * o que passa de 72 bytes.
   */
  hash(password: string): Promise<string>;
}
