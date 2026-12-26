import { beforeEach, describe, expect, it } from '@jest/globals';
import {
  Entity,
  MinLengthRule,
  MinRule,
  NotFoundError,
  RequiredRule,
  Validator,
  type CrudRepository,
  type EntityProps,
  type FindByIdRepository,
  type Page,
  type PageRequest,
  type UseCase,
} from '../index';

// ---------------------------------------------------------------------------
// Exemplo: uma entidade Product e um repositório em memória que implementa CrudRepository.
// Na aplicação, a implementação seria um banco (SQL ou não), um arquivo ou uma API externa:
// o código que usa o repositório não muda.
// ---------------------------------------------------------------------------

interface ProductProps extends EntityProps {
  readonly name: string;
  readonly price: number;
  readonly active: boolean;
}

class Product extends Entity<ProductProps> {
  constructor(props: ProductProps) {
    super(props);
  }

  get name(): string {
    return this.props.name;
  }

  get price(): number {
    return this.props.price;
  }

  get active(): boolean {
    return this.props.active;
  }

  /** Entidades são imutáveis: uma mudança gera uma nova instância com o mesmo id. */
  withPrice(price: number): Product {
    return new Product({ ...this.props, price });
  }

  protected validate(): void {
    Validator.validate([
      { fieldCode: 'product.name', value: this.props.name, rules: [new RequiredRule(), new MinLengthRule(2)] },
      { fieldCode: 'product.price', value: this.props.price, rules: [new RequiredRule(), new MinRule(0)] },
    ]);
  }
}

/** O filtro é próprio de cada repositório: aqui, parte do nome e situação. */
interface ProductFilter {
  readonly name?: string;
  readonly active?: boolean;
}

class InMemoryProductRepository implements CrudRepository<Product, ProductFilter> {
  private readonly rows = new Map<string, Product>();

  async create(product: Product): Promise<void> {
    this.rows.set(product.id, product);
  }

  async update(product: Product): Promise<void> {
    if (!this.rows.has(product.id)) throw new NotFoundError(`Product ${product.id} not found`);
    this.rows.set(product.id, product);
  }

  async delete(id: string): Promise<void> {
    if (!this.rows.delete(id)) throw new NotFoundError(`Product ${id} not found`);
  }

  async findById(id: string): Promise<Product | null> {
    return this.rows.get(id) ?? null;
  }

  async findPage({ page, size, filter, sort = [] }: PageRequest<Product, ProductFilter>): Promise<Page<Product>> {
    const matches = [...this.rows.values()].filter(
      product =>
        (filter?.name === undefined || product.name.toLowerCase().includes(filter.name.toLowerCase())) &&
        (filter?.active === undefined || product.active === filter.active),
    );
    matches.sort((a, b) => {
      for (const { field, direction } of sort) {
        const order = a[field] < b[field] ? -1 : a[field] > b[field] ? 1 : 0;
        if (order !== 0) return direction === 'asc' ? order : -order;
      }
      return 0;
    });
    const start = (page - 1) * size;
    return {
      items: matches.slice(start, start + size),
      page,
      size,
      total: matches.length,
      totalPages: Math.ceil(matches.length / size),
    };
  }
}

/** Um caso de uso depende só da interface menor de que precisa, e não do CRUD inteiro. */
class GetProductPrice implements UseCase<string, number> {
  constructor(private readonly products: FindByIdRepository<Product>) {}

  async execute(id: string): Promise<number> {
    const product = await this.products.findById(id);
    if (!product) throw new NotFoundError(`Product ${id} not found`);
    return product.price;
  }
}

// ---------------------------------------------------------------------------

const product = (name: string, price: number, active = true) => new Product({ name, price, active });

describe('CrudRepository: exemplo em memória', () => {
  let repository: InMemoryProductRepository;

  beforeEach(() => {
    repository = new InMemoryProductRepository();
  });

  it('create grava e findById encontra pelo id', async () => {
    const coffee = product('Café', 20);
    await repository.create(coffee);

    expect(await repository.findById(coffee.id)).toBe(coffee);
  });

  it('findById devolve null para um id que não existe', async () => {
    expect(await repository.findById('00000000-0000-4000-8000-000000000000')).toBeNull();
  });

  it('update troca a entidade guardada pela nova versão, com o mesmo id', async () => {
    const coffee = product('Café', 20);
    await repository.create(coffee);
    await repository.update(coffee.withPrice(25));

    const saved = await repository.findById(coffee.id);
    expect(saved?.price).toBe(25);
    expect(saved?.equals(coffee)).toBe(true);
  });

  it('update e delete lançam NotFoundError para um id que não existe', async () => {
    const coffee = product('Café', 20);

    await expect(repository.update(coffee)).rejects.toBeInstanceOf(NotFoundError);
    await expect(repository.delete(coffee.id)).rejects.toBeInstanceOf(NotFoundError);
  });

  it('delete remove pelo id', async () => {
    const coffee = product('Café', 20);
    await repository.create(coffee);
    await repository.delete(coffee.id);

    expect(await repository.findById(coffee.id)).toBeNull();
  });
});

describe('FindPageRepository: consulta paginada', () => {
  let repository: InMemoryProductRepository;

  beforeEach(async () => {
    repository = new InMemoryProductRepository();
    const items = [product('Café', 20), product('Chá', 12), product('Leite', 8), product('Açúcar', 6), product('Café descafeinado', 24, false)];
    for (const item of items) await repository.create(item);
  });

  it('devolve a página pedida com o total de itens e de páginas', async () => {
    const page = await repository.findPage({ page: 2, size: 2, sort: [{ field: 'price', direction: 'asc' }] });

    expect(page.items.map(item => item.name)).toEqual(['Chá', 'Café']);
    expect(page).toMatchObject({ page: 2, size: 2, total: 5, totalPages: 3 });
  });

  it('a última página pode vir incompleta', async () => {
    const page = await repository.findPage({ page: 3, size: 2, sort: [{ field: 'price', direction: 'asc' }] });

    expect(page.items.map(item => item.name)).toEqual(['Café descafeinado']);
  });

  it('aplica o filtro antes de paginar, e o total conta só o que passou no filtro', async () => {
    const page = await repository.findPage({
      page: 1,
      size: 10,
      filter: { name: 'café', active: true },
    });

    expect(page.items.map(item => item.name)).toEqual(['Café']);
    expect(page).toMatchObject({ total: 1, totalPages: 1 });
  });

  it('ordena por vários campos', async () => {
    const page = await repository.findPage({
      page: 1,
      size: 10,
      sort: [
        { field: 'active', direction: 'asc' },
        { field: 'name', direction: 'desc' },
      ],
    });

    expect(page.items.map(item => item.name)).toEqual(['Café descafeinado', 'Leite', 'Chá', 'Café', 'Açúcar']);
  });

  it('sem resultados, devolve a página vazia com 0 páginas', async () => {
    const page = await repository.findPage({ page: 1, size: 10, filter: { name: 'pão' } });

    expect(page).toEqual({ items: [], page: 1, size: 10, total: 0, totalPages: 0 });
  });
});

describe('caso de uso com uma interface menor', () => {
  it('GetProductPrice recebe só um FindByIdRepository', async () => {
    const repository = new InMemoryProductRepository();
    const coffee = product('Café', 20);
    await repository.create(coffee);
    const getPrice = new GetProductPrice(repository);

    expect(await getPrice.execute(coffee.id)).toBe(20);
    await expect(getPrice.execute('00000000-0000-4000-8000-000000000000')).rejects.toBeInstanceOf(NotFoundError);
  });

  it('nos testes do caso de uso, basta implementar o método que ele usa', async () => {
    const onlyFindById: FindByIdRepository<Product> = { findById: async () => product('Chá', 12) };

    expect(await new GetProductPrice(onlyFindById).execute('qualquer')).toBe(12);
  });
});
