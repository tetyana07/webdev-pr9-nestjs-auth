import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { createHash, randomUUID } from 'crypto';
import { UsersService } from '../users/users.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

const SALT_ROUNDS = 10;

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.usersService.findByEmail(dto.email);
    if (existing) {
      throw new ConflictException('Користувач з таким email вже існує');
    }
    const passwordHash = await bcrypt.hash(dto.password, SALT_ROUNDS);
    const user = await this.usersService.create(dto.email, passwordHash);
    return {
      id: user.id,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    };
  }

  async login(dto: LoginDto) {
    const user = await this.usersService.findByEmail(dto.email);
    if (!user) {
      throw new UnauthorizedException('Невірні облікові дані');
    }
    const isMatch = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedException('Невірні облікові дані');
    }
    return await this.issueTokens(user.id, user.email, user.role);
  }

  async refresh(refreshToken: string | undefined) {
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token відсутній');
    }
    let payload: { sub: string };
    try {
      payload = await this.jwtService.verifyAsync(refreshToken, {
        secret: process.env.JWT_REFRESH_SECRET || 'refreshSecretKey',
      });
    } catch {
      throw new UnauthorizedException('Недійсний refresh token');
    }
    const user = await this.usersService.findById(payload.sub);
    if (!user || !user.hashedRefreshToken) {
      throw new UnauthorizedException('Сесію завершено');
    }
    const isMatch = await bcrypt.compare(
      this.prepare(refreshToken),
      user.hashedRefreshToken,
    );
    if (!isMatch) {
      throw new UnauthorizedException('Недійсний refresh token');
    }
    return await this.issueTokens(user.id, user.email, user.role);
  }

  async logout(userId: string) {
    await this.usersService.setRefreshToken(userId, null);
  }

  private async issueTokens(id: string, email: string, role: string) {
    const payload = { sub: id, email, role };
    const accessToken = await this.jwtService.signAsync(payload, {
      secret: process.env.JWT_ACCESS_SECRET || 'accessSecretKey',
      expiresIn: '15m',
    });
    const refreshToken = await this.jwtService.signAsync(payload, {
      secret: process.env.JWT_REFRESH_SECRET || 'refreshSecretKey',
      expiresIn: '7d',
      jwtid: randomUUID(),
    });
    const hash = await bcrypt.hash(this.prepare(refreshToken), SALT_ROUNDS);
    await this.usersService.setRefreshToken(id, hash);
    return { accessToken, refreshToken };
  }

  private prepare(token: string) {
    return createHash('sha256').update(token).digest('hex');
  }
}