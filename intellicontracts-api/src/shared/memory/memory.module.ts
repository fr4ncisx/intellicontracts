// intellicontracts-api/src/shared/memory/memory.module.ts
import { Global, Module } from "@nestjs/common";
import { MemoryGuardService } from "./memory-guard.service";

@Global()
@Module({
  providers: [MemoryGuardService],
  exports: [MemoryGuardService],
})
export class MemoryModule {}
