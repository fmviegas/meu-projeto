import { v4 as uuidv4 } from 'uuid';
import { RequiredRule } from '../validation/basic.rules';
import { CustomRule } from '../validation/combinator.rules';
import { isValidDate } from '../validation/dates';
import { UuidRule } from '../validation/format.rules';
import { Validator } from '../validation/validator';

/** Dados básicos de toda entidade. As entidades concretas estendem esta interface com os seus campos. */
export interface EntityProps {
  /** UUID. Se não for informado, a entidade gera um UUID versão 4. */
  readonly id?: string;
  /** Data de criação. Se não for informada, é o momento atual. */
  readonly createdAt?: Date;
  /** Data da última alteração. Se não for informada, é igual a `createdAt`. */
  readonly updatedAt?: Date;
}

/** O que `clone()` pode mudar: tudo, menos a identidade e a data de criação. */
export type EntityChanges<TProps extends EntityProps> = Partial<Omit<TProps, 'id' | 'createdAt'>>;

const idRules = [new RequiredRule(), new UuidRule()];
// Só Date: um texto, mesmo sendo uma data, quebraria os getters.
const dateRules = [new RequiredRule(), new CustomRule(isValidDate, 'invalid.date')];

/**
 * Entidade base. Cada entidade concreta:
 * - estende `EntityProps` com os seus campos e passa os dados para `super(props)`;
 * - implementa `validate()` com o `Validator`, lendo os dados de `this.props`;
 * - tem um construtor que recebe só os props, porque `clone()` o chama assim.
 *
 * O construtor confere o id e as datas e chama `validate()`, então uma entidade criada é sempre
 * válida. Como `validate()` roda dentro do construtor da base, ela deve usar só `this.props`:
 * campos declarados na classe concreta ainda não foram inicializados nesse momento.
 */
export abstract class Entity<TProps extends EntityProps = EntityProps> {
  readonly id: string;
  protected readonly props: Readonly<TProps & { id: string; createdAt: Date; updatedAt: Date }>;

  protected constructor(props: TProps) {
    // Um id informado pode vir de fora (banco, requisição): aceita UUID de qualquer versão.
    const { id = uuidv4(), createdAt = new Date(), updatedAt = createdAt } = props;
    Validator.validate([
      { fieldCode: 'entity.id', value: id, rules: idRules },
      { fieldCode: 'entity.createdAt', value: createdAt, rules: dateRules },
      // Sem updatedAt, ele repete createdAt: não acusa a mesma falha duas vezes.
      ...(props.updatedAt === undefined
        ? []
        : [{ fieldCode: 'entity.updatedAt', value: updatedAt, rules: dateRules }]),
    ]);

    this.id = id;
    // Copia as datas: um Date é mutável, e quem o passou poderia alterá-lo depois.
    this.props = Object.freeze({
      ...props,
      id,
      createdAt: new Date(createdAt),
      updatedAt: new Date(updatedAt),
    });
    this.validate();
  }

  get createdAt(): Date {
    return new Date(this.props.createdAt);
  }

  get updatedAt(): Date {
    return new Date(this.props.updatedAt);
  }

  /** Valida os dados da entidade. Lança `ValidationException` com todas as falhas. */
  protected abstract validate(): void;

  /**
   * Cópia da entidade com as mudanças informadas, validada de novo. A original não muda.
   * Mantém o id e `createdAt`; `updatedAt` passa a ser o momento atual, a não ser que seja informado.
   */
  clone(changes: EntityChanges<TProps> = {}): this {
    const EntityClass = this.constructor as new (props: TProps) => this;
    return new EntityClass({
      ...this.props,
      ...changes,
      id: this.id,
      createdAt: this.props.createdAt,
      updatedAt: changes.updatedAt ?? new Date(),
    });
  }

  /** Duas entidades são iguais quando são da mesma classe e têm o mesmo id. */
  equals(other?: Entity | null): boolean {
    if (other === null || other === undefined) return false;
    if (other === this) return true;
    return other.constructor === this.constructor && other.id === this.id;
  }
}
