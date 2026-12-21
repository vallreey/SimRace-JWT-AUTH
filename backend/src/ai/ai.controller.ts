import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { AiService } from './ai.service';
import { LapDraftDto } from './dto/lap-draft.dto';

@UseGuards(AuthGuard)
@Controller('ai')
export class AiController {
  constructor(private readonly ai: AiService) {}

  @Post('lap-draft')
  createLapDraft(@Body() dto: LapDraftDto) {
    return this.ai.createLapDraft(dto.text);
  }
}
