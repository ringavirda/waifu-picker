import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  UseGuards,
} from "@nestjs/common";
import {
  CreateTeamBody,
  TeamVoteBody,
  type SessionUser,
} from "@waifu-picker/contracts";
import { CurrentUser } from "../auth/current-user.decorator.js";
import { SignedInGuard } from "../auth/signed-in.guard.js";
import { Voter } from "../auth/voter.decorator.js";
import { TeamsService } from "./teams.service.js";

@Controller("teams")
export class TeamsController {
  constructor(private readonly teams: TeamsService) {}

  @Get()
  list(@Voter() voter: string) {
    return this.teams.list(voter);
  }

  @Post()
  @UseGuards(SignedInGuard)
  create(
    @CurrentUser() user: SessionUser,
    @Body({ schema: CreateTeamBody }) body: CreateTeamBody,
  ) {
    return this.teams.create(user, body);
  }

  @Get(":id")
  get(@Param("id") id: string, @Voter() voter: string) {
    return this.teams.get(id, voter);
  }

  @Put(":id/vote")
  vote(
    @Param("id") id: string,
    @Body({ schema: TeamVoteBody }) body: TeamVoteBody,
    @Voter() voter: string,
  ) {
    return this.teams.vote(id, body.value, voter);
  }

  @Delete(":id/vote")
  clearVote(@Param("id") id: string, @Voter() voter: string) {
    return this.teams.vote(id, null, voter);
  }

  @Delete(":id")
  @HttpCode(204)
  @UseGuards(SignedInGuard)
  async remove(@Param("id") id: string, @CurrentUser() user: SessionUser) {
    await this.teams.remove(id, user);
  }
}
