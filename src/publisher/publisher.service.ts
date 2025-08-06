import { Injectable, NotFoundException } from '@nestjs/common';
import { CreatePublisherDto } from './dto/create-publisher.dto';
import { UpdatePublisherDto } from './dto/update-publisher.dto';
import { PublisherQueryDto } from './dto/publisher-query.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { Prisma } from 'generated/prisma';

@Injectable()
export class PublisherService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createPublisherDto: CreatePublisherDto) {
    const newPublisher = await this.prisma.publisher.create({
      data: {
        ...createPublisherDto,
      },
    });
    return {
      message: 'Publisher created successfully',
      data: newPublisher,
    };
  }

  async findAll(queryDto: PublisherQueryDto) {
    const {
      page = 1,
      limit = 10,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      cursor,
      includeCount = true,
    } = queryDto;

    // Build where clause for search
    const whereClause: Prisma.PublisherWhereInput = search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { address: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {};

    // Build orderBy clause
    const orderBy: Prisma.PublisherOrderByWithRelationInput = {
      [sortBy]: sortOrder,
    };

    // Cursor-based pagination untuk dataset besar
    if (cursor) {
      const publishers = await this.prisma.publisher.findMany({
        where: whereClause,
        orderBy,
        take: limit + 1, // +1 untuk cek hasNextPage
        cursor: { id: cursor },
        skip: 1, // Skip cursor item
      });

      const hasNextPage = publishers.length > limit;
      const data = hasNextPage ? publishers.slice(0, -1) : publishers;
      const nextCursor = hasNextPage ? data[data.length - 1]?.id : null;

      return {
        data,
        meta: {
          limit,
          hasNextPage,
          nextCursor,
          sortBy,
          sortOrder,
        },
      };
    }

    // Offset-based pagination dengan optimasi
    const skip = (page - 1) * limit;

    // Parallel execution untuk count dan data jika includeCount = true
    const [publishers, totalCount] = await Promise.all([
      this.prisma.publisher.findMany({
        where: whereClause,
        orderBy,
        skip,
        take: limit,
        // Select hanya field yang diperlukan untuk mengurangi transfer data
        select: {
          id: true,
          name: true,
          address: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      // Hanya jalankan count jika diperlukan
      includeCount
        ? this.prisma.publisher.count({ where: whereClause })
        : Promise.resolve(0),
    ]);

    const totalPages = includeCount ? Math.ceil(totalCount / limit) : 0;
    const hasNextPage = includeCount
      ? page < totalPages
      : publishers.length === limit;
    const hasPreviousPage = page > 1;

    return {
      data: publishers,
      meta: {
        ...(includeCount && { totalCount, totalPages }),
        currentPage: page,
        limit,
        hasNextPage,
        hasPreviousPage,
        sortBy,
        sortOrder,
        search,
      },
    };
  }

  async findOne(id: string) {
    const publisher = await this.prisma.publisher.findUnique({
      where: {
        id,
      },
    });
    if (!publisher) {
      throw new NotFoundException('Publisher not found');
    }
    return publisher;
  }

  async update(id: string, updatePublisherDto: UpdatePublisherDto) {
    try {
      const updatedPublisher = await this.prisma.publisher.update({
        where: {
          id,
        },
        data: updatePublisherDto,
      });
      return {
        message: 'Publisher updated successfully',
        data: updatedPublisher,
      };
    } catch (error) {
      if (error.code === 'P2025') {
        throw new NotFoundException('Publisher not found');
      }
      throw error;
    }
  }

  async remove(id: string) {
    try {
      await this.prisma.publisher.delete({
        where: {
          id,
        },
      });
      return {
        message: 'Publisher deleted successfully',
      };
    } catch (error) {
      if (error.code === 'P2025') {
        throw new NotFoundException('Publisher not found');
      }
      throw error;
    }
  }
}
