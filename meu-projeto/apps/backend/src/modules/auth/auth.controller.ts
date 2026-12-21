import { Controller, Get } from '@nestjs/common';

@Controller('auth')
export class AuthController {
  @Get()
  getInfo(): { message: string } {
    return { message: 'auth module is working' };
  }
}
