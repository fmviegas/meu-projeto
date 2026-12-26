import {
  EmailRule,
  Entity,
  MaxLengthRule,
  MinLengthRule,
  PersonNameRule,
  RequiredRule,
  Validator,
  type EntityProps,
  type ValidationField,
} from '@meu-projeto/shared';

export interface UserProps extends EntityProps {
  readonly name: string;
  readonly email: string;
  /** Hash da senha, gerado por um `PasswordHasher`. Nunca a senha digitada. */
  readonly passwordHash: string;
}

/**
 * Usuário. Uma instância é sempre válida. O nome perde os espaços sobrando e o e-mail fica em
 * minúsculas, para que `Ana@x.com` e `ana@x.com` sejam o mesmo usuário.
 */
export class User extends Entity<UserProps> {
  constructor(props: UserProps) {
    super({ ...props, name: User.normalizeName(props.name), email: User.normalizeEmail(props.email) });
  }

  get name(): string {
    return this.props.name;
  }

  get email(): string {
    return this.props.email;
  }

  get passwordHash(): string {
    return this.props.passwordHash;
  }

  // Os valores podem vir de uma requisição: o que não for texto segue como veio, e a validação acusa.
  static normalizeName(name: string): string {
    return typeof name === 'string' ? name.trim().replace(/\s+/g, ' ') : name;
  }

  static normalizeEmail(email: string): string {
    return typeof email === 'string' ? email.trim().toLowerCase() : email;
  }

  /** Regras do nome e do e-mail, para validar um cadastro antes de existir o hash da senha. */
  static profileFields({ name, email }: Pick<UserProps, 'name' | 'email'>): ValidationField[] {
    return [
      {
        fieldCode: 'user.name',
        value: User.normalizeName(name),
        rules: [new RequiredRule(), new MinLengthRule(2), new MaxLengthRule(100), new PersonNameRule()],
      },
      {
        fieldCode: 'user.email',
        value: User.normalizeEmail(email),
        rules: [new RequiredRule(), new EmailRule()],
      },
    ];
  }

  protected validate(): void {
    Validator.validate([
      ...User.profileFields(this.props),
      { fieldCode: 'user.passwordHash', value: this.props.passwordHash, rules: [new RequiredRule()] },
    ]);
  }
}
