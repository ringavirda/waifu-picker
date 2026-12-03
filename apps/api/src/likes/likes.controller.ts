import { Controller, Delete, Get, Param, Put } from "@nestjs/common";
import { Voter } from "../auth/voter.decorator.js";
import { LikesService } from "./likes.service.js";

@Controller("likes/:type/:id")
export class LikesController {
  constructor(private readonly likes: LikesService) {}

  @Get()
  state(
    @Param("type") type: string,
    @Param("id") id: string,
    @Voter() voter: string,
  ) {
    return this.likes.state(type, id, voter);
  }

  @Put()
  like(
    @Param("type") type: string,
    @Param("id") id: string,
    @Voter() voter: string,
  ) {
    return this.likes.like(type, id, voter);
  }

  @Delete()
  unlike(
    @Param("type") type: string,
    @Param("id") id: string,
    @Voter() voter: string,
  ) {
    return this.likes.unlike(type, id, voter);
  }
}
