import { PrismaClient, PartyRole, ContractStatus, UserRole } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import * as crypto from 'node:crypto';
import type { Buffer } from 'node:buffer';
import * as process from 'node:process';

const connectionString =
  process.env.DATABASE_URL ||
  'postgresql://postgres:admin@localhost:5432/intellicontracts_db?schema=public';
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function hashPassword(password: string) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = await new Promise<Buffer>((resolve, reject) => {
    crypto.scrypt(
      password,
      salt,
      64,
      { N: 16384, r: 8, p: 1 },
      (err: Error | null, key: Buffer) => {
        if (err) reject(err);
        else resolve(key);
      },
    );
  });
  return `${salt}:${derivedKey.toString('hex')}`;
}

async function main() {
  const adminEmail = 'admin@intellicontracts.com';
  const existingAdmin = await prisma.user.findUnique({
    where: { email: adminEmail },
  });
  const adminPasswordHash = await hashPassword('AdminSecret2026!');
  if (!existingAdmin) {
    await prisma.user.create({
      data: {
        email: adminEmail,
        fullName: 'Global Platform Administrator',
        role: UserRole.ADMIN,
        passwordHash: adminPasswordHash,
      },
    });
  }

  const demoEmail = 'freelancer@intellicontracts.com';
  const existingUser = await prisma.user.findUnique({
    where: { email: demoEmail },
  });

  const passwordHash = await hashPassword('Password123!');

  const user = existingUser ?? (await prisma.user.create({
    data: {
      email: demoEmail,
      fullName: 'Jane Freelancer, Senior Distributed Architect',
      role: UserRole.USER,
      passwordHash,
      defaultPublicKeyJwk: {
        kty: 'EC',
        crv: 'P-256',
        x: 'Wk8...',
        y: 'Kp2...',
      },
    },
  }));

  const sampleContractId = 'a1b2c3d4-e5f6-4a5b-8c9d-0e1f2a3b4c5d';
  const existingContract = await prisma.contract.findUnique({
    where: { id: sampleContractId },
  });

  if (!existingContract) {
    const canonicalPayload = {
      title: 'Distributed Cloud Architecture & Kubernetes Orchestration',
      currency: 'USD',
      terms: {
        ipOwnershipHoldback: true,
        scopeCreepProtection: true,
        feedbackTimeoutHours: 72,
      },
    };

    const canonicalHash = crypto
      .createHash('sha256')
      .update(JSON.stringify(canonicalPayload))
      .digest('hex');

    const pinHash = crypto.createHash('sha256').update('482910').digest('hex');

    await prisma.contract.create({
      data: {
        id: sampleContractId,
        issuerId: user.id,
        title: 'Distributed Cloud Architecture & Kubernetes Orchestration',
        category: 'DEVOPS_CLOUD',
        status: ContractStatus.DRAFT,
        canonicalHashSha256: canonicalHash,
        canonicalPayload,
        verificationPinHash: pinHash,
        expiresAtUtc: new Date(Date.now() + 30 * 86400000),
        parties: {
          create: [
            {
              role: PartyRole.ISSUER_FREELANCER,
              legalName: 'Jane Freelancer LLC',
              email: demoEmail,
              taxIdentifier: 'US-EIN-99281',
              publicKeyJwk: { kty: 'EC', crv: 'P-256' },
            },
            {
              role: PartyRole.RECIPIENT_CLIENT,
              legalName: 'Enterprise Cloud Technologies Inc.',
              email: 'enterprise@techcorp.com',
              taxIdentifier: 'US-EIN-55412',
              publicKeyJwk: { kty: 'EC', crv: 'P-256' },
              invitationToken: 'invitation-sample-token-abc-123',
              invitationTokenExpiresAt: new Date(Date.now() + 14 * 86400000),
            },
          ],
        },
        milestones: {
          create: [
            {
              title: 'Phase 1: Terraform IaC Foundations',
              description: 'Deploy AWS Multi-Account Landing Zone with Terragrunt',
              deliverableCriteria: 'All modules validated via tfsec and automated PR plan',
              amountCents: 500000,
              currency: 'USD',
              estimatedDueDate: new Date(Date.now() + 14 * 86400000),
            },
            {
              title: 'Phase 2: Zero-Trust Mesh & Cilium',
              description: 'eBPF-based network policy enforcement and WireGuard encryption',
              deliverableCriteria: 'Mutual TLS verified with latency overhead under 2ms',
              amountCents: 750000,
              currency: 'USD',
              estimatedDueDate: new Date(Date.now() + 28 * 86400000),
            },
          ],
        },
      },
    });
  }
}

main()
  .catch((e) => {
    process.stderr.write(`${e}\n`);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
