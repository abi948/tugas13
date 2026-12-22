import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { AuthService } from './auth.service';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    const [skema, token] = (req.headers.authorization ?? '').split(' ');
    if (skema !== 'Bearer' || !token || !this.auth.verify(token)) {
      throw new UnauthorizedException('Silakan login terlebih dahulu');
    }
    return true;
  }
}
