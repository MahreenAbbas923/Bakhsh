import { Prisma } from '@prisma/client';
import type { AuthRepository } from '../../../domain/repositories/AuthRepository.js';
import type { UserRecord } from '../../../domain/repositories/UserRepository.js';
import { prisma } from '../prisma/client.js';

export class PrismaAuthRepository implements AuthRepository {
  async findUserById(id: string): Promise<UserRecord | null> {
    const user = await prisma.user.findUnique({ where: { id }, include: { role: true } });
    return user && user.isActive
      ? { id: user.id, email: user.email, phone: user.phone, fullName: user.fullName, role: user.role.name, passwordHash: user.passwordHash }
      : null;
  }

  async createSession(userId: string, sessionId: string, expiresAt: Date): Promise<void> {
    await prisma.authSession.create({ data: { id: sessionId, userId, expiresAt } });
  }

  async isSessionActive(userId: string, sessionId: string): Promise<boolean> {
    const result = await prisma.authSession.findFirst({
      where: { id: sessionId, userId, revokedAt: null, expiresAt: { gt: new Date() }, user: { isActive: true } },
      select: { id: true },
    });
    return result !== null;
  }

  async revokeSession(userId: string, sessionId: string): Promise<void> {
    await prisma.authSession.updateMany({ where: { id: sessionId, userId, revokedAt: null }, data: { revokedAt: new Date() } });
  }

  async createResetToken(userId: string, tokenHash: string, expiresAt: Date): Promise<void> {
    await prisma.$transaction(async tx => {
      await tx.passwordResetToken.deleteMany({ where: { userId } });
      await tx.passwordResetToken.create({ data: { userId, tokenHash, expiresAt } });
    });
  }

  async consumeResetToken(tokenHash: string, newPasswordHash: string, now: Date): Promise<boolean> {
    try {
      return await prisma.$transaction(async tx => {
        // Conditional atomic update: only one request can claim this hash before expiry.
        const claimed = await tx.passwordResetToken.updateMany({
          where: { tokenHash, consumedAt: null, expiresAt: { gt: now }, user: { isActive: true } },
          data: { consumedAt: now },
        });
        if (claimed.count !== 1) return false;
        const reset = await tx.passwordResetToken.findUniqueOrThrow({ where: { tokenHash }, select: { userId: true } });
        await tx.user.update({ where: { id: reset.userId }, data: { passwordHash: newPasswordHash } });
        await tx.authSession.updateMany({ where: { userId: reset.userId, revokedAt: null }, data: { revokedAt: now } });
        return true;
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') return false;
      throw error;
    }
  }
}
