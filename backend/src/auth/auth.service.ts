import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Repository } from 'typeorm';
import * as argon2 from 'argon2';
import { randomBytes } from 'crypto';
import { User } from '../entities/user.entity';
import { VerificationToken } from '../entities/verification-token.entity';
import { MailService } from '../mail/mail.service';
import { AppConfig } from '../config/configuration';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectRepository(User)
    private readonly users: Repository<User>,
    @InjectRepository(VerificationToken)
    private readonly tokens: Repository<VerificationToken>,
    private readonly mail: MailService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService<AppConfig, true>,
  ) {}

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  async signup(rawEmail: string, password: string): Promise<void> {
    const email = this.normalizeEmail(rawEmail);

    const existing = await this.users
      .createQueryBuilder('u')
      .where('lower(u.email) = :email', { email })
      .getOne();
    if (existing) {
      // Do not reveal verification status; treat as a generic conflict.
      throw new ConflictException('An account with this email already exists.');
    }

    const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
    const user = this.users.create({
      email,
      passwordHash,
      emailVerified: false,
    });
    await this.users.save(user);

    await this.issueVerificationToken(user);
  }

  private async issueVerificationToken(user: User): Promise<void> {
    // Issuing a new token invalidates earlier unused ones.
    await this.tokens
      .createQueryBuilder()
      .update()
      .set({ usedAt: () => 'now()' })
      .where('user_id = :userId AND used_at IS NULL', { userId: user.id })
      .execute();

    const ttlHours = this.config.get('verificationTokenTtlHours', {
      infer: true,
    });
    const token = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + ttlHours * 60 * 60 * 1000);

    await this.tokens.save(
      this.tokens.create({ token, userId: user.id, expiresAt, usedAt: null }),
    );

    await this.mail.sendVerificationEmail(user.email, token);
  }

  async verify(token: string): Promise<void> {
    if (!token) {
      throw new BadRequestException('Verification token is required.');
    }
    const record = await this.tokens.findOne({ where: { token } });
    if (!record || record.usedAt) {
      throw new BadRequestException('This verification link is invalid or has already been used.');
    }
    if (record.expiresAt.getTime() < Date.now()) {
      throw new BadRequestException('This verification link has expired. Request a new one.');
    }

    record.usedAt = new Date();
    await this.tokens.save(record);
    await this.users.update({ id: record.userId }, { emailVerified: true });
  }

  async resendVerification(rawEmail: string): Promise<void> {
    const email = this.normalizeEmail(rawEmail);
    const user = await this.users
      .createQueryBuilder('u')
      .where('lower(u.email) = :email', { email })
      .getOne();

    // Only re-issue for a real, still-unverified account. Respond the same way
    // regardless so the endpoint does not leak which emails are registered.
    if (user && !user.emailVerified) {
      await this.issueVerificationToken(user);
    }
  }

  async login(rawEmail: string, password: string): Promise<string> {
    const email = this.normalizeEmail(rawEmail);
    const user = await this.users
      .createQueryBuilder('u')
      .where('lower(u.email) = :email', { email })
      .getOne();

    const invalid = new UnauthorizedException('Invalid email or password.');
    if (!user) {
      // Verify against a dummy hash to keep timing roughly constant.
      await argon2.verify(
        '$argon2id$v=19$m=65536,t=3,p=4$c29tZXNhbHRzb21lc2FsdA$RdescudvJCsgt3ub+b+dWRWJTmaaJObG',
        password,
      ).catch(() => false);
      throw invalid;
    }
    const ok = await argon2.verify(user.passwordHash, password);
    if (!ok) {
      throw invalid;
    }
    if (!user.emailVerified) {
      throw new UnauthorizedException('Account not verified. Check your email or request a new link.');
    }

    return this.jwt.sign(
      { sub: user.id, email: user.email },
      { secret: this.config.get('jwt', { infer: true }).secret },
    );
  }
}
