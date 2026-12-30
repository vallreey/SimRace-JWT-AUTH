import { Controller, Get } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';

@SkipThrottle()
@Controller()
export class AppController {
  @Get()
  root() {
    return {
      service: 'simracing-backend',
      status: 'ok',
      message: 'Pit Wall API aktif. Gunakan /health untuk cek status.',
    };
  }

  @Get('health')
  health() {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
    };
  }
}
