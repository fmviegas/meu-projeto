import { describe, expect, it } from '@jest/globals';
import {
  EmailRule,
  Entity,
  MaxLengthRule,
  MinLengthRule,
  RequiredRule,
  StrongPasswordRule,
  UuidRule,
  ValidationException,
  Validator,
  type EntityProps,
} from '../index';

/** Entidade concreta de exemplo, como as que a aplicação vai ter. */
interface UserProps extends EntityProps {
  readonly name: string;
  readonly email: string;
  readonly password: string;
}

class User extends Entity<UserProps> {
  constructor(props: UserProps) {
    super(props);
  }

  get name(): string {
    return this.props.name;
  }

  get email(): string {
    return this.props.email;
  }

  get password(): string {
    return this.props.password;
  }

  protected validate(): void {
    Validator.validate([
      { fieldCode: 'user.name', value: this.props.name, rules: [new RequiredRule(), new MinLengthRule(3), new MaxLengthRule(100)] },
      { fieldCode: 'user.email', value: this.props.email, rules: [new RequiredRule(), new EmailRule()] },
      { fieldCode: 'user.password', value: this.props.password, rules: [new RequiredRule(), new StrongPasswordRule()] },
    ]);
  }
}

/** Outra entidade, para conferir que classes diferentes nunca são iguais. */
class Product extends Entity {
  constructor(props: EntityProps = {}) {
    super(props);
  }

  protected validate(): void {}
}

const valid: UserProps = { name: 'Ana Silva', email: 'ana@example.com', password: 'Senha#123' };
const knownId = '3f2504e0-4f89-41d3-9a0c-0305e82c3301';

function validationCodes(create: () => unknown): string[] {
  try {
    create();
  } catch (exception) {
    if (exception instanceof ValidationException) return exception.errors.map(error => error.fullCode);
    throw exception;
  }
  throw new Error('nenhuma ValidationException foi lançada');
}

describe('Entity', () => {
  describe('id', () => {
    it('gera um UUID versão 4 quando o id não é informado', () => {
      const user = new User(valid);

      expect(new UuidRule(4).validate(user.id)).toBeNull();
    });

    it('gera um id diferente para cada entidade', () => {
      const ids = new Set(Array.from({ length: 100 }, () => new User(valid).id));

      expect(ids.size).toBe(100);
    });

    it('mantém o id informado, de qualquer versão de UUID', () => {
      const v7 = '01890a5d-ac96-774b-bcce-b302099a8057';

      expect(new User({ ...valid, id: knownId }).id).toBe(knownId);
      expect(new User({ ...valid, id: v7 }).id).toBe(v7);
    });

    it('rejeita um id informado que não é UUID', () => {
      expect(validationCodes(() => new User({ ...valid, id: '123' }))).toEqual(['entity.id.invalid.uuid']);
      expect(validationCodes(() => new User({ ...valid, id: '' }))).toEqual(['entity.id.required']);
    });

    it('guarda o id nos props, para a entidade concreta usar', () => {
      const user = new User(valid);

      expect((user as unknown as { props: UserProps }).props.id).toBe(user.id);
    });
  });

  describe('validate', () => {
    it('cria a entidade quando os dados são válidos', () => {
      const user = new User(valid);

      expect(user).toBeInstanceOf(Entity);
      expect([user.name, user.email, user.password]).toEqual([valid.name, valid.email, valid.password]);
    });

    it('lança uma única ValidationException com as falhas de todos os campos', () => {
      const codes = validationCodes(() => new User({ name: 'Al', email: 'ana', password: 'fraca' }));

      expect(codes).toEqual(['user.name.min.length', 'user.email.invalid.email', 'user.password.min.length']);
    });

    it('acusa os campos obrigatórios vazios', () => {
      const codes = validationCodes(() => new User({ name: '', email: ' ', password: '' }));

      expect(codes).toEqual(['user.name.required', 'user.email.required', 'user.password.required']);
    });

    it('não deixa alterar os dados depois de criada', () => {
      const user = new User(valid);
      const props = (user as unknown as { props: UserProps }).props;

      expect(Object.isFrozen(props)).toBe(true);
      expect(() => {
        (props as { name: string }).name = 'Outro';
      }).toThrow(TypeError);
      expect(user.name).toBe(valid.name);
    });
  });

  describe('equals', () => {
    it('é verdadeiro para a mesma instância e para entidades da mesma classe com o mesmo id', () => {
      const user = new User({ ...valid, id: knownId });
      const sameId = new User({ name: 'Outro Nome', email: 'outro@example.com', password: 'Outra#456', id: knownId });

      expect(user.equals(user)).toBe(true);
      expect(user.equals(sameId)).toBe(true);
      expect(sameId.equals(user)).toBe(true);
    });

    it('é falso para ids diferentes, mesmo com dados iguais', () => {
      expect(new User(valid).equals(new User(valid))).toBe(false);
    });

    it('é falso para entidades de classes diferentes com o mesmo id', () => {
      const user = new User({ ...valid, id: knownId });
      const product = new Product({ id: knownId });

      expect(user.equals(product)).toBe(false);
      expect(product.equals(user)).toBe(false);
    });

    it('é falso para null e undefined', () => {
      const user = new User(valid);

      expect(user.equals(null)).toBe(false);
      expect(user.equals(undefined)).toBe(false);
      expect(user.equals()).toBe(false);
    });
  });
});
