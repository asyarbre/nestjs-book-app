import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { CreateBookDto } from './dto/create-book.dto';
import { UpdateBookDto } from './dto/update-book.dto';
import { PrismaService } from '../prisma/prisma.service';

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

  async findAll() {
    return await this.prisma.book.findMany({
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
