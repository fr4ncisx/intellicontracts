import {
  Controller,
  Get,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from "@nestjs/common";
import { UserRole } from "@prisma/client";
import { JwtAuthGuard } from "../auth/presentation/guards/jwt-auth.guard";
import { RolesGuard } from "../../shared/security/roles.guard";
import { Roles } from "../../shared/security/roles.decorator";
import { AdminService } from "./admin.service";

@Controller("admin")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get("stats")
  @HttpCode(HttpStatus.OK)
  public async getStats() {
    return this.adminService.getStats();
  }

  @Get("users")
  @HttpCode(HttpStatus.OK)
  public async getUsers(
    @Query("limit") limit?: string,
    @Query("offset") offset?: string,
  ) {
    const parsedLimit = limit ? Number.parseInt(limit, 10) : 50;
    const parsedOffset = offset ? Number.parseInt(offset, 10) : 0;
    return this.adminService.getUsers(parsedLimit, parsedOffset);
  }

  @Get("contracts")
  @HttpCode(HttpStatus.OK)
  public async getContracts(
    @Query("limit") limit?: string,
    @Query("offset") offset?: string,
  ) {
    const parsedLimit = limit ? Number.parseInt(limit, 10) : 50;
    const parsedOffset = offset ? Number.parseInt(offset, 10) : 0;
    return this.adminService.getContracts(parsedLimit, parsedOffset);
  }
}
