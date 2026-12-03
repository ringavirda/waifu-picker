import { type DynamicModule, Module } from "@nestjs/common";
import { PassportModule } from "@nestjs/passport";
import { SessionSerializer } from "./session.serializer.js";
import { TestLoginController } from "./test-login.controller.js";

@Module({})
export class AuthModule {
  /** @param testLogin registers POST /auth/test-login; off, the route does not exist */
  static register(testLogin: boolean): DynamicModule {
    return {
      module: AuthModule,
      imports: [PassportModule.register({ session: true })],
      controllers: testLogin ? [TestLoginController] : [],
      providers: [SessionSerializer],
    };
  }
}
