import {
  Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Req, UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { CreateLapDto } from './dto/create-lap.dto';
import { UpdateLapDto } from './dto/update-lap.dto';
import { LapsService } from './laps.service';

@UseGuards(AuthGuard) // seluruh endpoint /laps bersifat privat
@Controller('laps')
export class LapsController {
  constructor(private laps: LapsService) {}

  @Get() findAll(@Req() req) { return this.laps.findAll(req.user.sub); }

  @Get(':id') findOne(@Req() req, @Param('id', ParseUUIDPipe) id: string) {
    return this.laps.findOne(req.user.sub, id);
  }

  @Post() create(@Req() req, @Body() dto: CreateLapDto) {
    return this.laps.create(req.user.sub, dto);
  }

  @Patch(':id') update(@Req() req, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateLapDto) {
    return this.laps.update(req.user.sub, id, dto);
  }

  @Delete(':id') remove(@Req() req, @Param('id', ParseUUIDPipe) id: string) {
    return this.laps.remove(req.user.sub, id);
  }
}
