import { describe, it, expect, beforeEach } from "bun:test";
import { AdminController } from "../../../../src/modules/admin/admin.controller";
import { AdminService, type AdminStatsDto, type AdminUserItemDto, type AdminContractItemDto } from "../../../../src/modules/admin/admin.service";
import { UserRole, ContractStatus } from "@prisma/client";

describe("AdminController", () => {
  let controller: AdminController;
  let mockService: Partial<AdminService>;

  const mockStats: AdminStatsDto = {
    totalUsers: 10,
    totalContracts: 5,
    contractsByStatus: {
      DRAFT: 2,
      PENDING_SIGNATURES: 1,
      PARTIALLY_SIGNED: 0,
      FULLY_SIGNED: 2,
      EXPIRED: 0,
      VOIDED: 0,
    },
    totalMilestones: 8,
    totalVolumeCents: 1500000,
  };

  const mockUsers: readonly AdminUserItemDto[] = [
    {
      id: "u-1",
      email: "u1@test.com",
      fullName: "User One",
      role: UserRole.USER,
      accountType: "INDIVIDUAL",
      country: "Argentina",
      state: "Buenos Aires",
      city: "CABA",
      phone: "+541112345678",
      createdAt: new Date().toISOString(),
    },
  ];

  const mockContracts: readonly AdminContractItemDto[] = [
    {
      id: "c-1",
      title: "Contract 1",
      category: "SOFTWARE_DEVELOPMENT",
      status: ContractStatus.FULLY_SIGNED,
      canonicalHashSha256: "abc123hash",
      issuer: {
        id: "u-1",
        email: "u1@test.com",
        fullName: "User One",
      },
      partiesCount: 2,
      milestonesCount: 3,
      createdAtUtc: new Date().toISOString(),
      expiresAtUtc: new Date().toISOString(),
    },
  ];

  beforeEach(() => {
    mockService = {
      getStats: async () => mockStats,
      getUsers: async (_limit?: number, _offset?: number) => mockUsers,
      getContracts: async (_limit?: number, _offset?: number) => mockContracts,
    };
    controller = new AdminController(mockService as AdminService);
  });

  it("should return platform statistics via getStats", async () => {
    const result = await controller.getStats();
    expect(result.totalUsers).toBe(10);
    expect(result.totalContracts).toBe(5);
    expect(result.totalVolumeCents).toBe(1500000);
    expect(result.contractsByStatus.FULLY_SIGNED).toBe(2);
  });

  it("should return users list with parsed pagination", async () => {
    let receivedLimit: number | undefined;
    let receivedOffset: number | undefined;

    mockService.getUsers = async (limit?: number, offset?: number) => {
      receivedLimit = limit;
      receivedOffset = offset;
      return mockUsers;
    };

    const result = await controller.getUsers("20", "10");
    expect(result).toHaveLength(1);
    expect(result[0].email).toBe("u1@test.com");
    expect(receivedLimit).toBe(20);
    expect(receivedOffset).toBe(10);
  });

  it("should return contracts list with parsed pagination", async () => {
    let receivedLimit: number | undefined;
    let receivedOffset: number | undefined;

    mockService.getContracts = async (limit?: number, offset?: number) => {
      receivedLimit = limit;
      receivedOffset = offset;
      return mockContracts;
    };

    const result = await controller.getContracts("15", "0");
    expect(result).toHaveLength(1);
    expect(result[0].title).toBe("Contract 1");
    expect(receivedLimit).toBe(15);
    expect(receivedOffset).toBe(0);
  });
});
