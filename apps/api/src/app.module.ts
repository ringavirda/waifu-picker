import { type DynamicModule, Module } from "@nestjs/common";
import { AuthModule } from "./auth/auth.module.js";
import { CommentsModule } from "./comments/comments.module.js";
import { ENV, type Env } from "./config/env.js";
import { HealthController } from "./health/health.controller.js";
import { LikesModule } from "./likes/likes.module.js";
import { LiveModule } from "./live/live.module.js";
import { PollsModule } from "./polls/polls.module.js";
import { PrismaModule } from "./prisma/prisma.module.js";
import { TeamsModule } from "./teams/teams.module.js";

@Module({})
export class AppModule {
  static register(env: Env): DynamicModule {
    return {
      module: AppModule,
      imports: [
        PrismaModule,
        LiveModule,
        AuthModule.register(env.testLogin),
        PollsModule,
        TeamsModule,
        LikesModule,
        CommentsModule,
      ],
      controllers: [HealthController],
      providers: [{ provide: ENV, useValue: env }],
      exports: [ENV],
      global: true,
    };
  }
}
