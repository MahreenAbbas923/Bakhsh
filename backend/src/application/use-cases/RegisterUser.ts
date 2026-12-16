import bcrypt from 'bcrypt';
import { DomainError } from '../../domain/errors/DomainError.js';
import type { UserRepository } from '../../domain/repositories/UserRepository.js';
import type { RegisterUserInput } from '../dto/user.js';
export class RegisterUser {
  constructor(private readonly users: UserRepository) {}
  async execute(data: RegisterUserInput) {
    if (await this.users.findByEmail(data.email)) throw new DomainError('Email already registered',409);
    const passwordHash = await bcrypt.hash(data.password,12);
    const user = await this.users.create({...data,passwordHash});
    return {id:user.id,email:user.email,fullName:user.fullName,role:user.role};
  }
}