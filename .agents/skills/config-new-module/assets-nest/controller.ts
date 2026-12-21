import { Controller, Get } from '@nestjs/common';

@Controller('__MODULE_NAME__')
export class __CLASS_NAME__Controller {
  @Get()
  getInfo(): { message: string } {
    return { message: '__MODULE_NAME__ module is working' };
  }
}
