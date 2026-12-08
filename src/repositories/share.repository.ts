import { prisma } from "@/lib/prisma";

export async function listSharesByOrg(organizationId: string) {
  return prisma.oneTimeShare.findMany({
    where: { organizationId },
    select: {
      id: true,
      label: true,
      expiresAt: true,
      consumedAt: true,
      maxViews: true,
      viewCount: true,
      createdAt: true,
      createdBy: {
        select: { id: true, name: true, email: true },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
}

export async function createOneTimeShare(input: {
  organizationId: string;
  createdById: string;
  secretId?: string;
  label?: string;
  tokenHash: string;
  ciphertext: string;
  iv: string;
  authTag: string;
  expiresAt: Date;
  maxViews: number;
}) {
  return prisma.oneTimeShare.create({
    data: input,
    select: {
      id: true,
      organizationId: true,
      label: true,
      expiresAt: true,
      maxViews: true,
      viewCount: true,
      createdAt: true,
    },
  });
}

export async function consumeShareAtomically(tokenHash: string) {
  const now = new Date();

  return prisma.$transaction(async (tx) => {
    const share = await tx.oneTimeShare.findUnique({
      where: { tokenHash },
    });

    if (!share) {
      return { status: "NOT_FOUND" as const };
    }

    if (share.expiresAt <= now) {
      return { status: "EXPIRED" as const };
    }

    if (share.consumedAt !== null || share.viewCount >= share.maxViews) {
      return { status: "CONSUMED" as const };
    }

    const nextViewCount = share.viewCount + 1;
    const isBurned = nextViewCount >= share.maxViews;

    // Optimistic concurrency guard ensures two concurrent requests cannot both read the same last view
    const updated = await tx.oneTimeShare.updateMany({
      where: {
        id: share.id,
        viewCount: share.viewCount,
        consumedAt: null,
        expiresAt: { gt: now },
      },
      data: {
        viewCount: nextViewCount,
        consumedAt: isBurned ? now : null,
      },
    });

    if (updated.count === 0) {
      return { status: "CONSUMED" as const };
    }

    return {
      status: "OK" as const,
      share,
      remainingViews: Math.max(0, share.maxViews - nextViewCount),
    };
  });
}
