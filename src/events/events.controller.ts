import { Body, Controller, Get, Param, Patch, Query } from '@nestjs/common';
import { EventsService } from './events.service.js';
import { UpdateEventDto } from './dto/update-event.dto.js';
import { FindAllEventsQueryDto } from './dto/find-all-events-query.dto.js';

@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Get()
  async findAll(@Query() query: FindAllEventsQueryDto) {
    return this.eventsService.findAll(query);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.eventsService.findOne(id);
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() updateEventDto: UpdateEventDto) {
    return this.eventsService.update(id, updateEventDto);
  }

  @Get(':id/availability')
  async getAvailability(@Param('id') id: string) {
    return this.eventsService.getAvailability(id);
  }
}
