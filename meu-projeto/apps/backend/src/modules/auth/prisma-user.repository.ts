import { Injectable } from '@nestjs/common';
import { User, type UserRepository } from '@meu-projeto/auth';
import { ConflictError } from '@meu-projeto/shared';
import { isUniqueViolation } from '../../prisma/errors.js';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(user: User): Promise<void> {
    try {
      await this.users.create(toRow(user));
    } catch (error) {
      if (isUniqueViolation(error, 'users_email_key')) {
        throw new ConflictError('user.email.already.in.use');
      }
      throw error;
    }
  }

  async findById(id: string): Promise<User | null> {
    const row = await this.users.where({ id }).first();
    return row && toEntity(row);
  }

  async findByEmail(email: string): Promise<User | null> {
    const row = await this.users.where({ email }).first();
    return row && toEntity(row);
  }

  private get users() {
    return this.prisma.db.orm.public.User;
  }
}

function toRow(user: User) {
  const { id, name, email, passwordHash, createdAt, updatedAt } = user;
  return { id, name, email, passwordHash, createdAt, updatedAt };
}

function toEntity(row: ReturnType<typeof toRow>): User {
  return new User(row);
}
