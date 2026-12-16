import { Controller, Get, Module } from "@nestjs/common";

@Controller("health")
class HealthController {
  @Get()
  getHealth() {
    return {
      service: "ravenport-api",
      status: "ok",
      timestamp: new Date().toISOString(),
      version: "0.1.0",
    };
  }
}

@Module({ controllers: [HealthController] })
export class HealthModule {}
