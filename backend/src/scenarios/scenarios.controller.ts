import { Body, Controller, Get, Param, Post, Put } from '@nestjs/common';
import { ScenariosService } from './scenarios.service';

@Controller('scenarios')
export class ScenariosController {
  constructor(private readonly scenarios: ScenariosService) {}

  @Get()
  list() { return this.scenarios.list(); }

  @Get(':id')
  get(@Param('id') id: string) { return this.scenarios.get(id); }

  @Post()
  create(@Body() body: unknown) { return this.scenarios.create(body); }

  @Put(':id')
  update(@Param('id') id: string, @Body() body: unknown) { return this.scenarios.update(id, body); }
}
