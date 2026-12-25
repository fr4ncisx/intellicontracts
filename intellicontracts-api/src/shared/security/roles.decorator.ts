import { SetMetadata, CustomDecorator } from "@nestjs/common";
import { UserRole } from "@prisma/client";

export const ROLES_KEY = "roles";

export const Roles = (...roles: readonly UserRole[]): CustomDecorator<string> =>
  SetMetadata(ROLES_KEY, roles);
