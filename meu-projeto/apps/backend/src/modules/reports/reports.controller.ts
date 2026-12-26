import { Public } from '@nestjs/authentication';
import { Controller, Get } from '@nestjs/common';

@Controller('reports')
export class ReportsController {
  @Public()
  @Get()
  getInfo(): { message: string } {
    return { message: 'reports module is working' };
  }
}
