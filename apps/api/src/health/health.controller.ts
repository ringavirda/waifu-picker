import { Controller, Get } from "@nestjs/common";
import { hostname } from "node:os";

@Controller("health")
export class HealthController {
  @Get()
  check() {
    return { status: "ok", instance: hostname() };
  }
}
