import { UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Replace the real Firebase Admin with a fake, so no real tokens or network are needed
vi.mock('../firebase.js', () => ({
  firebaseAuth: { verifyIdToken: vi.fn() },
}));

import { firebaseAuth } from '../firebase.js';
import { FirebaseAuthGuard } from './firebase-auth.guard.js';

const verifyIdToken = vi.mocked(firebaseAuth.verifyIdToken);

/** Builds a fake request context with an optional Authorization header. */
function contextWith(authorization?: string) {
  const request: { headers: Record<string, string>; user?: unknown } = {
    headers: authorization ? { authorization } : {},
  };
  const context = {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
  return { context, request };
}

describe('FirebaseAuthGuard', () => {
  const guard = new FirebaseAuthGuard();

  beforeEach(() => {
    verifyIdToken.mockReset();
  });

  it('rejects a request with no Authorization header (401)', async () => {
    const { context } = contextWith();
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects a header that is not "Bearer <token>" (401)', async () => {
    const { context } = contextWith('Basic abc123');
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects an invalid or expired token (401)', async () => {
    verifyIdToken.mockRejectedValue(new Error('auth/id-token-expired'));
    const { context } = contextWith('Bearer bad-token');

    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('allows a valid token and attaches the user to the request', async () => {
    verifyIdToken.mockResolvedValue({ uid: 'user-123', email: 'a@b.com' } as never);
    const { context, request } = contextWith('Bearer good-token');

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(verifyIdToken).toHaveBeenCalledWith('good-token');
    expect(request.user).toEqual({ uid: 'user-123', email: 'a@b.com' });
  });
});
