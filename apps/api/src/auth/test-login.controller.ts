import { Body, Controller, HttpCode, Post, Req } from "@nestjs/common";
import type { Request } from "express";
import { TestLoginBody } from "@waifu-picker/contracts";
import { PrismaService } from "../prisma/prisma.service.js";

@Controller("auth")
export class TestLoginController {
  constructor(private readonly prisma: PrismaService) {}

  @Post("test-login")
  @HttpCode(204)
  async login(
    @Body({ schema: TestLoginBody }) body: TestLoginBody,
    @Req() request: Request,
  ) {
    const googleId = `test:${body.name}`;
    const row = await this.prisma.user.upsert({
      where: { googleId },
      update: { name: body.name },
      create: { googleId, name: body.name },
    });
    const user = {
      id: row.id,
      name: row.name,
      avatarUrl: row.avatarUrl,
      isAdmin: false,
    };
    await new Promise<void>((resolve, reject) => {
      request.login(user, (error) => (error ? reject(error) : resolve()));
    });
  }
}
