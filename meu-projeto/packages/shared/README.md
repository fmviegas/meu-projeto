# @meu-projeto/shared

Pacote de infraestrutura usado pelos módulos e pelo backend: a entidade base, a interface de caso de uso, as interfaces de repositório, classes de erro e o validador de campos.

```bash
npm run build   # compila para dist/
npm test        # testes (Jest)
```

## Entidade base

Toda entidade da aplicação estende `Entity`. Os dados vêm numa interface que estende `EntityProps`:

```ts
import { EmailRule, Entity, RequiredRule, Validator, type EntityProps } from '@meu-projeto/shared';

interface UserProps extends EntityProps {
  readonly name: string;
  readonly email: string;
}

export class User extends Entity<UserProps> {
  constructor(props: UserProps) {
    super(props);
  }

  get name(): string {
    return this.props.name;
  }

  protected validate(): void {
    Validator.validate([
      { fieldCode: 'user.name', value: this.props.name, rules: [new RequiredRule()] },
      { fieldCode: 'user.email', value: this.props.email, rules: [new RequiredRule(), new EmailRule()] },
    ]);
  }
}
```

- **id:** UUID em texto. Se não for informado, a entidade gera um UUID versão 4 (biblioteca `uuid`). Um id informado tem de ser um UUID, de qualquer versão; se não for, o construtor lança `ValidationException` com `entity.id.invalid.uuid`.
- **validate():** o construtor da base chama `validate()`, então uma entidade criada é sempre válida. Leia os dados de `this.props`: os campos declarados na classe concreta ainda não existem quando `validate()` roda.
- **props:** congelados (`Object.freeze`), não podem ser alterados depois da criação. Exponha cada campo com um getter.
- **createdAt e updatedAt:** `Date`. Sem valor, `createdAt` é o momento atual e `updatedAt` repete `createdAt`. Ao ler do banco, passe as duas. Uma data inválida lança `ValidationException` (`entity.createdAt.invalid.date`).
- **clone(mudanças):** a forma de alterar uma entidade: `user.clone({ name: 'Ana Souza' })` devolve uma cópia validada, com o mesmo id e `createdAt` e com `updatedAt` atual. A original não muda. Exige que o construtor da classe concreta receba só os props.
- **equals(outra):** verdadeiro quando as duas entidades são da mesma classe e têm o mesmo id. Os outros campos não importam.

O shared usa o `uuid` 11, a última versão que também é distribuída em CommonJS. A partir da 12, o `uuid` é só ESM, e o Jest dos pacotes (em CommonJS) não o carrega sem a flag experimental `--experimental-vm-modules`.

## Caso de uso

Cada operação da aplicação (cadastrar usuário, emitir nota, cancelar pedido...) é um caso de uso, também chamado de *application service*. Todo caso de uso implementa `UseCase<I, O>`, que tem um único método:

```ts
interface UseCase<I, O> {
  execute(input: I): Promise<O>;
}
```

```ts
import { ValidationError, ValidationException, type UseCase } from '@meu-projeto/shared';

interface RegisterUserInput { name: string; email: string; password: string }
interface RegisterUserOutput { id: string; name: string; email: string }

export class RegisterUser implements UseCase<RegisterUserInput, RegisterUserOutput> {
  constructor(private readonly users: UserRepository, private readonly hasher: PasswordHasher) {}

  async execute(input: RegisterUserInput): Promise<RegisterUserOutput> {
    if (await this.users.findByEmail(input.email)) {
      throw new ValidationException([new ValidationError('user.email', 'already.in.use')]);
    }
    const user = new User({ name: input.name, email: input.email, passwordHash: await this.hasher.hash(input.password) });
    await this.users.save(user);
    return { id: user.id, name: user.name, email: user.email };
  }
}
```

- **Entrada e saída:** são tipos próprios do caso de uso. A saída expõe só o que quem chamou precisa (aqui, sem a senha).
- **Dependências:** repositórios e serviços externos entram pelo construtor, como interfaces. Nos testes, basta passar implementações em memória.
- **Erros:** regras de negócio violadas viram `DomainError` (ou subclasses). No backend, o `DomainErrorFilter` responde com o status certo (aqui, 422).

O exemplo completo, com a entidade `User`, o repositório em memória e os testes, está em `src/usecase/UseCase.test.ts`.

## Repositórios

Os repositórios guardam e buscam entidades. As interfaces ficam em `src/data` e não dizem nada sobre **onde** os dados ficam: a implementação pode ser um banco SQL ou NoSQL, um arquivo, uma API externa ou a memória (nos testes).

| Interface | Método | Equivale a |
|---|---|---|
| `CreateRepository<E>` | `create(entity): Promise<void>` | insert |
| `UpdateRepository<E>` | `update(entity): Promise<void>` | update |
| `DeleteRepository` | `delete(id): Promise<void>` | delete |
| `FindByIdRepository<E>` | `findById(id): Promise<E \| null>` | select pelo id |
| `FindPageRepository<E, F>` | `findPage(request): Promise<Page<E>>` | select paginado |
| `CrudRepository<E, F>` | todos os acima | — |

- **Convenções:** `findById` devolve `null` quando não encontra. `update` e `delete` lançam `NotFoundError` (404) quando o id não existe.
- **Paginação:** `PageRequest` tem `page` (começa em 1), `size`, `filter` (opcional, do tipo `F` de cada repositório) e `sort` (opcional, lista de `{ field, direction: 'asc' | 'desc' }`). A resposta, `Page<E>`, traz `items`, `page`, `size`, `total` (todos os itens que passam no filtro) e `totalPages`.
- **Interfaces pequenas:** o caso de uso depende só do que usa. A implementação concreta implementa o `CrudRepository`.

```ts
import { NotFoundError, type CrudRepository, type FindByIdRepository, type UseCase } from '@meu-projeto/shared';

interface ProductFilter { name?: string; active?: boolean }

// A implementação (banco, memória...) implementa tudo:
export class ProductDbRepository implements CrudRepository<Product, ProductFilter> { /* ... */ }

// O caso de uso pede só o que precisa:
export class GetProductPrice implements UseCase<string, number> {
  constructor(private readonly products: FindByIdRepository<Product>) {}

  async execute(id: string): Promise<number> {
    const product = await this.products.findById(id);
    if (!product) throw new NotFoundError(`Product ${id} not found`);
    return product.price;
  }
}

const page = await products.findPage({ page: 1, size: 20, filter: { active: true }, sort: [{ field: 'name', direction: 'asc' }] });
```

O exemplo completo, com um repositório em memória e os testes, está em `src/data/repository.test.ts`.

## Erros

| Classe | Status HTTP | Uso |
|---|---|---|
| `DomainError` | 500 | Base de todos os erros da aplicação |
| `ValidationError` | 422 | Uma falha de validação. `new ValidationError('user.email', 'invalid.email')` tem `fullCode` = `user.email.invalid.email` |
| `ValidationException` | 422 | Todas as falhas de uma validação, em `errors` |
| `NotFoundError` | 404 | Recurso não encontrado |
| `ConflictError` | 409 | Conflito com o estado atual, como um registro duplicado recusado pelo banco |
| `UnauthorizedError` | 401 | Sem autenticação |

No backend, o `DomainErrorFilter` transforma esses erros em respostas HTTP com o status de cada um.

## Validação

```ts
import { EmailRule, MinLengthRule, RequiredRule, CpfRule, Validator } from '@meu-projeto/shared';

Validator.validate([
  { fieldCode: 'user.name', value: user.name, rules: [new RequiredRule(), new MinLengthRule(3)] },
  { fieldCode: 'user.email', value: user.email, rules: [new RequiredRule(), new EmailRule()] },
  { fieldCode: 'user.cpf', value: user.cpf, rules: [new CpfRule()] }, // opcional
]);
```

O `Validator.validate` roda todas as regras de todos os campos, na ordem declarada. Se tudo for válido, não retorna nada. Se algo falhar, lança uma única `ValidationException` com um `ValidationError` por falha. Use o `fullCode` de cada erro como chave de tradução.

### Campo opcional

**Só a `RequiredRule` reprova um valor vazio** (`null`, `undefined` ou texto em branco). Todas as outras regras aprovam o vazio:

- `[new EmailRule()]`: opcional, mas, se vier, tem de ser um e-mail válido;
- `[new RequiredRule(), new EmailRule()]`: obrigatório e válido. Vazio gera só `required`.

Ao escrever uma regra nova, comece o `validate` com `if (isEmpty(value)) return null;`.

### Regras

| Regra | Código | Critério |
|---|---|---|
| **Presença** | | |
| `RequiredRule` | `required` | Rejeita `null`, `undefined`, texto em branco e lista vazia. Aceita `0` e `false` |
| **Texto** | | |
| `MinLengthRule(min)` | `min.length` | Pelo menos `min` caracteres |
| `MaxLengthRule(max)` | `max.length` | Até `max` caracteres |
| `RangeLengthRule(min, max)` | `range.length` | Entre `min` e `max` caracteres |
| `PatternRule(regex, code?)` | `invalid.format` ou `code` | Casa com a expressão regular |
| `PersonNameRule({ fullName? })` | `invalid.name` | Nome de pessoa: letras com acento, hífen, apóstrofo e ponto de abreviação, sem espaços sobrando. Com `fullName: true`, exige sobrenome |
| `InRule(valores, code?)` | `not.allowed` ou `code` | É um dos valores permitidos (comparação estrita) |
| **Números** | | |
| `IntegerRule` | `invalid.integer` | Inteiro seguro. Rejeita `1.5`, `NaN` e o texto `'1'` |
| `MinRule(min)` / `MaxRule(max)` | `min.value` / `max.value` | Número finito dentro do limite |
| `RangeRule(min, max)` | `range.value` | Número finito entre `min` e `max` |
| `PrecisionRule(max)` | `max.decimals` | Número finito com até `max` casas decimais (`2` para reais). Arredonde o resultado de contas antes: `0.1 + 0.2` tem 17 casas |
| **Identificadores e web** | | |
| `UuidRule(versão?)` | `invalid.uuid` | UUID das versões 1 a 8, ou só da versão informada (`new UuidRule(4)`) |
| `EmailRule` | `invalid.email` | Endereço ASCII com domínio contendo ponto |
| `UrlRule({ protocols? })` | `invalid.url` | URL absoluta com host. Por padrão só `http` e `https` |
| **Senha** | | |
| `StrongPasswordRule(opções?)` | `min.length`, `max.length`, `missing.uppercase`, `missing.lowercase`, `missing.digit`, `missing.symbol` | Por padrão: de 8 a 128 caracteres, com maiúscula, minúscula, número e símbolo. Devolve a primeira exigência que falhar. Opções: `minLength`, `maxLength` e `uppercase`, `lowercase`, `digit`, `symbol` (`false` desliga) |
| **Documentos brasileiros** | | |
| `CpfRule` | `invalid.cpf` | Dígitos verificadores corretos, com máscara (`529.982.247-25`) ou sem |
| `CnpjRule` | `invalid.cnpj` | Numérico ou alfanumérico (`12.ABC.345/01DE-35`), com máscara ou sem |
| `CepRule` | `invalid.cep` | `01310-100` ou `01310100`. Não confere se o CEP existe |
| `PhoneBrRule` | `invalid.phone` | Fixo ou celular com DDD válido e `+55` opcional: `(11) 91234-5678`, `+55 11 3123-4567` |
| **Datas** | | |
| `DateRule` | `invalid.date` | `Date` válido ou `AAAA-MM-DD` existente |
| `DateBrRule` | `invalid.date` | `DD/MM/AAAA` existente |
| `DateTimeRule` | `invalid.datetime` | `Date` válido ou ISO 8601 com fuso: `2026-12-25T21:00:00-03:00` ou `...Z` |
| `AgeRule(min, max)` | `age.range` | Data de nascimento (como em `DateRule`) com idade entre `min` e `max` anos completos |
| `PastDateRule` | `date.not.past` | Antes de hoje (datas sem hora) ou de agora (data e hora). Se não for data: `invalid.date` |
| `FutureDateRule` | `date.not.future` | Depois de hoje ou de agora. Se não for data: `invalid.date` |
| `MinDateRule(limite)` | `date.min` | Igual ou depois do limite. Aceita `Date`, `AAAA-MM-DD` e ISO 8601, no valor e no limite. Limite vazio ou inválido: a regra passa |
| `MaxDateRule(limite)` | `date.max` | Igual ou antes do limite, com as mesmas regras da `MinDateRule` |
| **Comparação** | | |
| `EqualsRule(esperado, code?)` | `not.match` ou `code` | Igual ao esperado (`===`; dois `Date` pelo instante) |
| **Combinadores** | | |
| `CustomRule(função, code)` | `code` | Passa quando a função devolve `true`. A função só recebe valores não vazios |
| `AnyOfRule(regras, code)` | `code` | Passa se pelo menos uma das regras passar |
| `EachRule(regras)` | código da primeira falha | Aplica as regras a cada item da lista. Se o valor não for lista: `invalid.array` |
| `WhenRule(condição, regras)` | código da primeira falha | Só aplica as regras quando a condição (`boolean` ou função) é verdadeira |
| `RequiredIfRule(condição)` | `required` | Obrigatório só quando a condição é verdadeira |

Os limites das regras são inclusivos. Uma configuração inválida (como mínimo maior que o máximo) lança `RangeError` no construtor. Datas sem hora usam o calendário UTC. O valor de tipo errado (um número numa regra de texto, por exemplo) recebe o código da própria regra.

### Regras que dependem de outros campos

Não é preciso nenhum recurso especial: ao montar a lista de campos, os outros valores já estão disponíveis e entram como parâmetro da regra.

```ts
const p = this.props;
const company = p.type === 'company';

Validator.validate([
  // CPF para pessoa, CNPJ para empresa
  { fieldCode: 'account.document', value: p.document, rules: [
    new RequiredRule(),
    new WhenRule(!company, [new CpfRule()]),
    new WhenRule(company, [new CnpjRule()]),
  ] },
  // razão social obrigatória só para empresa
  { fieldCode: 'account.companyName', value: p.companyName, rules: [new RequiredIfRule(company)] },
  // confirmação de senha
  { fieldCode: 'account.passwordConfirmation', value: p.passwordConfirmation, rules: [new EqualsRule(p.password)] },
  // fim igual ou depois do início
  { fieldCode: 'account.trialEnd', value: p.trialEnd, rules: [new DateRule(), new MinDateRule(p.trialStart)] },
  // lista de e-mails, todos preenchidos e válidos
  { fieldCode: 'account.emails', value: p.emails, rules: [new RequiredRule(), new EachRule([new RequiredRule(), new EmailRule()])] },
  // CPF ou CNPJ no mesmo campo
  { fieldCode: 'payment.document', value: p.payerDocument, rules: [new AnyOfRule([new CpfRule(), new CnpjRule()], 'invalid.document')] },
]);
```

- **`WhenRule` e `RequiredIfRule`:** são as únicas, além da `RequiredRule`, que não aprovam o vazio por conta própria. Elas repassam o valor às regras de dentro, para que uma `RequiredRule` dentro delas funcione.
- **`MinDateRule` e `MaxDateRule`:** se o limite (o outro campo) estiver vazio ou inválido, a regra passa. Quem acusa o erro é a regra do outro campo, e a entidade não quebra com um `RangeError`.
- **`EachRule`:** o código não leva o índice do item (`account.emails.invalid.email`), para continuar servindo de chave de tradução.

### Regra personalizada

Uma regra é qualquer objeto com `validate(value)` que devolve `null` quando o valor é válido ou o código da falha:

```ts
import { isEmpty, type ValidationRule } from '@meu-projeto/shared';

export class SkuRule implements ValidationRule {
  validate(value: unknown): string | null {
    if (isEmpty(value)) return null;
    return typeof value === 'string' && /^[A-Z]{3}-\d{4}$/.test(value) ? null : 'invalid.sku';
  }
}
```

Para um formato simples, basta `new PatternRule(/^[A-Z]{3}-\d{4}$/, 'invalid.sku')`. Para uma condição de uma linha, `new CustomRule<number>(value => value % 2 === 0, 'not.even')`.
