import { Controller, Get, NotFoundException, Param } from "@nestjs/common";
import { z } from "zod";
import type { UserProfile } from "@waifu-picker/contracts";
import { UsersService } from "./users.service.js";

@Controller("users")
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get(":id")
  profile(@Param("id") id: string): Promise<UserProfile> {
    if (!z.uuid().safeParse(id).success) throw new NotFoundException();
    return this.users.profile(id);
  }
}
