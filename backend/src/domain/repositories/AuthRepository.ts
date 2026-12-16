import type { UserRecord } from './UserRepository.js';
export interface AuthRepository {
  findUserById(id: string): Promise<UserRecord | null>;
  createSession(userId: string, sessionId: string, expiresAt: Date): Promise<void>;
  isSessionActive(userId: string, sessionId: string): Promise<boolean>;
  revokeSession(userId: string, sessionId: string): Promise<void>;
  createResetToken(userId: string, tokenHash: string, expiresAt: Date): Promise<void>;
  consumeResetToken(tokenHash: string, newPasswordHash: string, now: Date): Promise<boolean>;
}
