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
import { CommentBody, type SessionUser } from "@waifu-picker/contracts";
import { CurrentUser } from "../auth/current-user.decorator.js";
import { SignedInGuard } from "../auth/signed-in.guard.js";
import { CommentsService } from "./comments.service.js";

@Controller("comments")
export class CommentsController {
  constructor(private readonly comments: CommentsService) {}

  @Get(":type/:id")
  list(@Param("type") type: string, @Param("id") id: string) {
    return this.comments.list(type, id);
  }

  @Post(":type/:id")
  @UseGuards(SignedInGuard)
  add(
    @Param("type") type: string,
    @Param("id") id: string,
    @CurrentUser() user: SessionUser,
    @Body({ schema: CommentBody }) body: CommentBody,
  ) {
    return this.comments.add(type, id, user, body.text);
  }

  @Delete(":id")
  @HttpCode(204)
  @UseGuards(SignedInGuard)
  async remove(@Param("id") id: string, @CurrentUser() user: SessionUser) {
    await this.comments.remove(id, user);
  }
}
