import { Controller, Get, UseGuards, Req } from '@nestjs/common';
import { AppService } from './app.service.js';
import { FirebaseAuthGuard } from './auth/firebase-auth.guard.js';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('authed')
  @UseGuards(FirebaseAuthGuard)
  getAuthed(@Req() req: any) {
    return 'Hello World';
  }
}
