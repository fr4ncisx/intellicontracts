import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../shared/prisma/prisma.service";
import { ContractStatus, UserRole } from "@prisma/client";

export interface AdminStatsDto {
  readonly totalUsers: number;
  readonly totalContracts: number;
  readonly contractsByStatus: Record<string, number>;
  readonly totalMilestones: number;
  readonly totalVolumeCents: number;
}

export interface AdminUserItemDto {
  readonly id: string;
  readonly email: string;
  readonly fullName: string;
  readonly role: UserRole;
  readonly accountType: string | null;
  readonly country: string | null;
  readonly state: string | null;
  readonly city: string | null;
  readonly phone: string | null;
  readonly createdAt: string;
}

export interface AdminContractItemDto {
  readonly id: string;
  readonly title: string;
  readonly category: string;
  readonly status: ContractStatus;
  readonly canonicalHashSha256: string | null;
  readonly issuer: {
    readonly id: string;
    readonly email: string;
    readonly fullName: string;
  };
  readonly partiesCount: number;
  readonly milestonesCount: number;
  readonly createdAtUtc: string;
  readonly expiresAtUtc: string;
}

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  public async getStats(): Promise<AdminStatsDto> {
    const [totalUsers, totalContracts, statusGroups, totalMilestones, volumeSum] =
      await Promise.all([
        this.prisma.user.count(),
        this.prisma.contract.count(),
        this.prisma.contract.groupBy({
          by: ["status"],
          _count: { status: true },
        }),
        this.prisma.contractMilestone.count(),
        this.prisma.contractMilestone.aggregate({
          _sum: { amountCents: true },
        }),
      ]);

    const contractsByStatus: Record<string, number> = {
      DRAFT: 0,
      PENDING_SIGNATURES: 0,
      PARTIALLY_SIGNED: 0,
      FULLY_SIGNED: 0,
      EXPIRED: 0,
      VOIDED: 0,
    };

    for (const group of statusGroups) {
      contractsByStatus[group.status] = group._count.status;
    }

    return {
      totalUsers,
      totalContracts,
      contractsByStatus,
      totalMilestones,
      totalVolumeCents: Number(volumeSum._sum.amountCents ?? 0),
    };
  }

  public async getUsers(limit = 50, offset = 0): Promise<readonly AdminUserItemDto[]> {
    const users = await this.prisma.user.findMany({
      take: Math.min(Math.max(limit, 1), 100),
      skip: Math.max(offset, 0),
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        accountType: true,
        country: true,
        state: true,
        city: true,
        phone: true,
        createdAt: true,
      },
    });

    return users.map((u) => ({
      ...u,
      createdAt: u.createdAt.toISOString(),
    }));
  }

  public async getContracts(
    limit = 50,
    offset = 0,
  ): Promise<readonly AdminContractItemDto[]> {
    const contracts = await this.prisma.contract.findMany({
      take: Math.min(Math.max(limit, 1), 100),
      skip: Math.max(offset, 0),
      orderBy: { createdAtUtc: "desc" },
      include: {
        issuer: {
          select: {
            id: true,
            email: true,
            fullName: true,
          },
        },
        _count: {
          select: {
            parties: true,
            milestones: true,
          },
        },
      },
    });

    return contracts.map((c) => ({
      id: c.id,
      title: c.title,
      category: c.category,
      status: c.status,
      canonicalHashSha256: c.canonicalHashSha256,
      issuer: c.issuer,
      partiesCount: c._count.parties,
      milestonesCount: c._count.milestones,
      createdAtUtc: c.createdAtUtc.toISOString(),
      expiresAtUtc: c.expiresAtUtc.toISOString(),
    }));
  }
}
