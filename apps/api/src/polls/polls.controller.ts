import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  UseGuards,
} from "@nestjs/common";
import {
  CreatePollBody,
  VoteBody,
  type SessionUser,
} from "@waifu-picker/contracts";
import { CurrentUser } from "../auth/current-user.decorator.js";
import { SignedInGuard } from "../auth/signed-in.guard.js";
import { Voter } from "../auth/voter.decorator.js";
import { PollsService } from "./polls.service.js";

@Controller("polls")
export class PollsController {
  constructor(private readonly polls: PollsService) {}

  @Get()
  list() {
    return this.polls.list();
  }

  @Post()
  @UseGuards(SignedInGuard)
  create(
    @CurrentUser() user: SessionUser,
    @Body({ schema: CreatePollBody }) body: CreatePollBody,
  ) {
    return this.polls.create(user, body);
  }

  @Get(":id")
  get(@Param("id") id: string, @Voter() voter: string) {
    return this.polls.get(id, voter);
  }

  @Delete(":id")
  @HttpCode(204)
  @UseGuards(SignedInGuard)
  async remove(@Param("id") id: string, @CurrentUser() user: SessionUser) {
    await this.polls.remove(id, user);
  }

  @Post(":id/votes")
  vote(
    @Param("id") id: string,
    @Body({ schema: VoteBody }) body: VoteBody,
    @Voter() voter: string,
  ) {
    return this.polls.vote(id, body.agentId, voter);
  }
}
