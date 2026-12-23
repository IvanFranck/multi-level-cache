import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { PaginationType } from '../common/types/pagination.type.js';
import { Event, Ticket, Prisma } from '../generated/prisma/client.js';
import { FindAllEventsQueryDto } from './dto/find-all-events-query.dto.js';
import { UpdateEventDto } from './dto/update-event.dto.js';

@Injectable()
export class EventsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: FindAllEventsQueryDto): Promise<PaginationType<Event>> {
    const { page = 1, limit = 10, search, city, withDetails = false } = query;
    const filters: Prisma.EventWhereInput[] = [];
    if (search) {
      filters.push(
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      );
    }
    if (city) {
      filters.push({ location: { contains: city, mode: 'insensitive' } });
    }
    const where: Prisma.EventWhereInput = filters.length ? { OR: filters } : {};

    const [events, totalItems] = await Promise.all([
      this.prisma.event.findMany({
        skip: (page - 1) * limit,
        take: limit,
        where,
        orderBy: {
          date: 'desc',
        },
        include: {
          organizer: withDetails,
          tickets: withDetails,
        },
      }),
      this.prisma.event.count({ where }),
    ]);
    return {
      data: events,
      page,
      limit,
      totalItems,
      totalPages: Math.ceil(totalItems / limit),
      hasNextPage: page < Math.ceil(totalItems / limit),
      hasPreviousPage: page > 1,
    };
  }

  async findOne(id: string): Promise<Event> {
    const event = await this.prisma.event.findUnique({
      where: { id },
      include: {
        organizer: true,
        tickets: true,
      },
    });
    if (!event) {
      throw new NotFoundException('Event not found');
    }
    return event;
  }

  async update(id: string, updateEventDto: UpdateEventDto): Promise<Event> {
    const event = await this.prisma.event.findUnique({
      where: { id },
    });
    if (!event) {
      throw new NotFoundException('Event not found');
    }
    return this.prisma.event.update({
      where: { id },
      data: updateEventDto,
    });
  }

  async getAvailability(id: string): Promise<Ticket[]> {
    return this.prisma.ticket.findMany({
      where: {
        eventId: id,
      },
    });
  }
}
