import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { SignupDto } from './dto/signup.dto';
import { LoginDto } from './dto/login.dto';
import { ResendDto } from './dto/resend.dto';
import { JwtAuthGuard, SESSION_COOKIE } from '../common/guards/jwt-auth.guard';
import {
  CurrentUser,
  AuthUser,
} from '../common/decorators/current-user.decorator';
import { AppConfig } from '../config/configuration';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService<AppConfig, true>,
  ) {}

  private cookieOptions() {
    const isProd = process.env.NODE_ENV === 'production';
    return {
      httpOnly: true,
      sameSite: 'lax' as const,
      secure: isProd,
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    };
  }

  @Post('signup')
  @HttpCode(201)
  async signup(@Body() dto: SignupDto): Promise<{ message: string }> {
    await this.auth.signup(dto.email, dto.password);
    return {
      message: 'Account created. Check your email to verify your account.',
    };
  }

  @Post('verify')
  @HttpCode(200)
  async verify(@Query('token') token: string): Promise<{ message: string }> {
    await this.auth.verify(token);
    return { message: 'Email verified. You can now log in.' };
  }

  @Post('resend-verification')
  @HttpCode(202)
  async resend(@Body() dto: ResendDto): Promise<{ message: string }> {
    await this.auth.resendVerification(dto.email);
    // Always the same response, regardless of whether an email was sent.
    return {
      message: 'If the account exists and is unverified, a new email has been sent.',
    };
  }

  @Post('login')
  @HttpCode(200)
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ user: AuthUser }> {
    const token = await this.auth.login(dto.email, dto.password);
    res.cookie(SESSION_COOKIE, token, this.cookieOptions());
    const decoded = JSON.parse(
      Buffer.from(token.split('.')[1], 'base64').toString(),
    );
    return { user: { id: decoded.sub, email: decoded.email } };
  }

  @Post('logout')
  @HttpCode(200)
  logout(@Res({ passthrough: true }) res: Response): { message: string } {
    res.clearCookie(SESSION_COOKIE, { path: '/' });
    return { message: 'Logged out.' };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@CurrentUser() user: AuthUser): { user: AuthUser } {
    return { user };
  }
}
