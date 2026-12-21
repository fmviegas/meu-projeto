import { Controller, Get } from '@nestjs/common';

@Controller('reports')
export class ReportsController {
  @Get()
  getInfo(): { message: string } {
    return { message: 'reports module is working' };
  }
}
