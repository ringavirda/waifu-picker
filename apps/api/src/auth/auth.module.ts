import { type DynamicModule, Module } from "@nestjs/common";
import { PassportModule } from "@nestjs/passport";
import { ENV, type Env } from "../config/env.js";
import { AuthController } from "./auth.controller.js";
import { AuthService } from "./auth.service.js";
import { UsersModule } from "../users/users.module.js";
import { GoogleStrategy } from "./google.strategy.js";
import { SessionSerializer } from "./session.serializer.js";
import { TestLoginController } from "./test-login.controller.js";

@Module({})
export class AuthModule {
  /** @param testLogin registers POST /auth/test-login; off, the route does not exist */
  static register(testLogin: boolean): DynamicModule {
    return {
      module: AuthModule,
      imports: [PassportModule.register({ session: true }), UsersModule],
      controllers: testLogin
        ? [AuthController, TestLoginController]
        : [AuthController],
      providers: [
        SessionSerializer,
        AuthService,
        {
          provide: GoogleStrategy,
          inject: [ENV, AuthService],
          useFactory: (env: Env, auth: AuthService) =>
            env.googleClientId && env.googleClientSecret
              ? new GoogleStrategy(
                  env.googleClientId,
                  env.googleClientSecret,
                  auth,
                )
              : null,
        },
      ],
    };
  }
}
