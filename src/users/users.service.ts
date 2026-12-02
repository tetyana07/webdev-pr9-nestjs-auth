import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserEntity } from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly usersRepo: Repository<UserEntity>,
  ) {}

  findByEmail(email: string) {
    return this.usersRepo.findOneBy({ email });
  }

  findById(id: string) {
    return this.usersRepo.findOneBy({ id });
  }

  async create(email: string, passwordHash: string) {
    const user = this.usersRepo.create({ email, passwordHash });
    return await this.usersRepo.save(user);
  }

  async setRefreshToken(id: string, hash: string | null) {
    await this.usersRepo.update(id, { hashedRefreshToken: hash });
  }
}