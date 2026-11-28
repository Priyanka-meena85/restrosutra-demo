import { prisma } from './prisma';

interface AuditInput {
  restaurantId?: string | null;
  branchId?: string | null;
  userId?: string | null;
  actorEmail: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string | null;
}

export async function logAudit(input: AuditInput): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        restaurantId: input.restaurantId ?? null,
        branchId: input.branchId ?? null,
        userId: input.userId ?? null,
        actorEmail: input.actorEmail,
        actorRole: input.actorRole,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId,
        metadata: (input.metadata ?? {}) as object,
        ipAddress: input.ipAddress ?? null,
      },
    });
  } catch (err) {
    console.error('AuditLog write failed:', err);
  }
}
