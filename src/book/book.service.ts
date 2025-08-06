import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { CreateBookDto } from './dto/create-book.dto';
import { UpdateBookDto } from './dto/update-book.dto';
import { BookQueryDto } from './dto/book-query.dto';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from 'generated/prisma';

@Injectable()
export class BookService {
  constructor(private prisma: PrismaService) {}

  async create(createBookDto: CreateBookDto) {
    const {
      title,
      description,
      publisherId,
      authorIds,
      categoryIds,
      thumbnail,
    } = createBookDto;

    // Verify that publisher exists
    const publisher = await this.prisma.publisher.findUnique({
      where: { id: publisherId },
    });

    if (!publisher) {
      throw new BadRequestException('Publisher not found');
    }

    // Verify that all authors exist if provided
    if (authorIds && authorIds.length > 0) {
      const authors = await this.prisma.author.findMany({
        where: { id: { in: authorIds } },
      });

      if (authors.length !== authorIds.length) {
        throw new BadRequestException('One or more authors not found');
      }
    }

    // Verify that all categories exist if provided
    if (categoryIds && categoryIds.length > 0) {
      const categories = await this.prisma.category.findMany({
        where: { id: { in: categoryIds } },
      });

      if (categories.length !== categoryIds.length) {
        throw new BadRequestException('One or more categories not found');
      }
    }

    // Create book with relationships
    await this.prisma.book.create({
      data: {
        title,
        description,
        publisherId,
        BookDetail: thumbnail
          ? {
              create: {
                thumbnail,
              },
            }
          : undefined,
        BookAuthor: authorIds
          ? {
              create: authorIds.map(authorId => ({
                authorId,
              })),
            }
          : undefined,
        BookCategory: categoryIds
          ? {
              create: categoryIds.map(categoryId => ({
                categoryId,
              })),
            }
          : undefined,
      },
      include: {
        publisher: true,
        BookDetail: true,
        BookAuthor: {
          include: {
            author: true,
          },
        },
        BookCategory: {
          include: {
            category: true,
          },
        },
      },
    });

    return {
      message: 'Book created successfully',
    };
  }

  async findAll(queryDto: BookQueryDto) {
    const {
      page = 1,
      limit = 10,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      cursor,
      includeCount = true,
      includeRelations = true,
    } = queryDto;

    // Build where clause for search
    const whereClause: Prisma.BookWhereInput = search
      ? {
          OR: [
            { title: { contains: search, mode: 'insensitive' } },
            { description: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {};

    // Build orderBy clause
    const orderBy: Prisma.BookOrderByWithRelationInput = {
      [sortBy]: sortOrder,
    };

    // Build select clause based on includeRelations
    const selectClause = {
      id: true,
      title: true,
      description: true,
      createdAt: true,
      updatedAt: true,
      ...(includeRelations && {
        publisher: {
          select: {
            id: true,
            name: true,
          },
        },
        BookDetail: {
          select: {
            id: true,
            thumbnail: true,
          },
        },
        BookAuthor: {
          select: {
            author: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        BookCategory: {
          select: {
            category: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      }),
    };

    // Cursor-based pagination untuk dataset besar
    if (cursor) {
      const books = await this.prisma.book.findMany({
        where: whereClause,
        orderBy,
        take: limit + 1, // +1 untuk cek hasNextPage
        cursor: { id: cursor },
        skip: 1, // Skip cursor item
        select: selectClause,
      });

      const hasNextPage = books.length > limit;
      const data = hasNextPage ? books.slice(0, -1) : books;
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
    const [books, totalCount] = await Promise.all([
      this.prisma.book.findMany({
        where: whereClause,
        orderBy,
        skip,
        take: limit,
        select: selectClause,
      }),
      // Hanya jalankan count jika diperlukan
      includeCount
        ? this.prisma.book.count({ where: whereClause })
        : Promise.resolve(0),
    ]);

    const totalPages = includeCount ? Math.ceil(totalCount / limit) : 0;
    const hasNextPage = includeCount
      ? page < totalPages
      : books.length === limit;
    const hasPreviousPage = page > 1;

    return {
      data: books,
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
    const book = await this.prisma.book.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        description: true,
        publisher: {
          select: {
            id: true,
            name: true,
          },
        },
        BookDetail: {
          select: {
            id: true,
            thumbnail: true,
          },
        },
        BookAuthor: {
          select: {
            author: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        BookCategory: {
          select: {
            category: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
    });

    if (!book) {
      throw new NotFoundException(`Book with ID ${id} not found`);
    }

    return book;
  }

  async update(id: string, updateBookDto: UpdateBookDto) {
    const {
      title,
      description,
      publisherId,
      authorIds,
      categoryIds,
      thumbnail,
    } = updateBookDto;

    // Check if book exists
    const existingBook = await this.prisma.book.findUnique({
      where: { id },
    });

    if (!existingBook) {
      throw new NotFoundException(`Book with ID ${id} not found`);
    }

    // Verify publisher if provided
    if (publisherId) {
      const publisher = await this.prisma.publisher.findUnique({
        where: { id: publisherId },
      });

      if (!publisher) {
        throw new BadRequestException('Publisher not found');
      }
    }

    // Verify authors if provided
    if (authorIds && authorIds.length > 0) {
      const authors = await this.prisma.author.findMany({
        where: { id: { in: authorIds } },
      });

      if (authors.length !== authorIds.length) {
        throw new BadRequestException('One or more authors not found');
      }
    }

    // Verify categories if provided
    if (categoryIds && categoryIds.length > 0) {
      const categories = await this.prisma.category.findMany({
        where: { id: { in: categoryIds } },
      });

      if (categories.length !== categoryIds.length) {
        throw new BadRequestException('One or more categories not found');
      }
    }

    // Prepare update data
    const updateData: any = {};

    if (title) updateData.title = title;
    if (description !== undefined) updateData.description = description;
    if (publisherId) updateData.publisherId = publisherId;

    if (thumbnail !== undefined) {
      updateData.BookDetail = {
        upsert: {
          create: { thumbnail },
          update: { thumbnail },
        },
      };
    }

    if (authorIds) {
      updateData.BookAuthor = {
        deleteMany: {},
        create: authorIds.map(authorId => ({ authorId })),
      };
    }

    if (categoryIds) {
      updateData.BookCategory = {
        deleteMany: {},
        create: categoryIds.map(categoryId => ({ categoryId })),
      };
    }

    // Update book with relationships
    const book = await this.prisma.book.update({
      where: { id },
      data: updateData,
      include: {
        publisher: true,
        BookDetail: true,
        BookAuthor: {
          include: {
            author: true,
          },
        },
        BookCategory: {
          include: {
            category: true,
          },
        },
      },
    });

    return book;
  }

  async remove(id: string) {
    // Check if book exists
    const existingBook = await this.prisma.book.findUnique({
      where: { id },
    });

    if (!existingBook) {
      throw new NotFoundException(`Book with ID ${id} not found`);
    }

    // Delete book (cascade delete will handle relationships)
    await this.prisma.book.delete({
      where: { id },
    });

    return { message: `Book with ID ${id} has been deleted` };
  }
}
