import { v4 as uuidv4 } from 'uuid';
import { RequiredRule } from '../validation/basic.rules';
import { UuidRule } from '../validation/format.rules';
import { Validator } from '../validation/validator';

/** Dados básicos de toda entidade. As entidades concretas estendem esta interface com os seus campos. */
export interface EntityProps {
  /** UUID. Se não for informado, a entidade gera um UUID versão 4. */
  readonly id?: string;
}

const idRules = [new RequiredRule(), new UuidRule()];

/**
 * Entidade base. Cada entidade concreta:
 * - estende `EntityProps` com os seus campos e passa os dados para `super(props)`;
 * - implementa `validate()` com o `Validator`, lendo os dados de `this.props`.
 *
 * O construtor confere o id e chama `validate()`, então uma entidade criada é sempre válida.
 * Como `validate()` roda dentro do construtor da base, ela deve usar só `this.props`: campos
 * declarados na classe concreta ainda não foram inicializados nesse momento.
 */
export abstract class Entity<TProps extends EntityProps = EntityProps> {
  readonly id: string;
  protected readonly props: Readonly<TProps & { id: string }>;

  protected constructor(props: TProps) {
    // Um id informado pode vir de fora (banco, requisição): aceita UUID de qualquer versão.
    if (props.id !== undefined) {
      Validator.validate([{ fieldCode: 'entity.id', value: props.id, rules: idRules }]);
    }
    this.id = props.id ?? uuidv4();
    this.props = Object.freeze({ ...props, id: this.id });
    this.validate();
  }

  /** Valida os dados da entidade. Lança `ValidationException` com todas as falhas. */
  protected abstract validate(): void;

  /** Duas entidades são iguais quando são da mesma classe e têm o mesmo id. */
  equals(other?: Entity | null): boolean {
    if (other === null || other === undefined) return false;
    if (other === this) return true;
    return other.constructor === this.constructor && other.id === this.id;
  }
}
