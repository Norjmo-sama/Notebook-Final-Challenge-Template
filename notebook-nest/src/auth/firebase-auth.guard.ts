import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { firebaseAuth } from '../firebase.js';

@Injectable()
export class FirebaseAuthGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {

    const request = context.switchToHttp().getRequest();

    const authHeader = request.headers.authorization;
    const [type, token] = authHeader?.split(' ') ?? [];

    if (!authHeader || type !== 'Bearer' || !token) {
      throw new UnauthorizedException('Invalid or missing authorization token');
    }

    try {
      const decoded = await firebaseAuth.verifyIdToken(token);

      request.user = {
        uid: decoded.uid,
        email: decoded.email
      };

    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }

    return true;
  }
}