import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateAuthorDto } from './dto/create-author.dto';
import { UpdateAuthorDto } from './dto/update-author.dto';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class AuthorService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createAuthorDto: CreateAuthorDto) {
    const newAuthor = await this.prisma.author.create({
      data: {
        name: createAuthorDto.name,
      },
    });

    return {
      message: 'Author created successfully',
      data: newAuthor,
    };
  }

  async findAll() {
    return await this.prisma.author.findMany({
      orderBy: {
        createdAt: 'desc',
      },
      select: {
        id: true,
        name: true,
      },
    });
  }

  async findOne(id: string) {
    const author = await this.prisma.author.findUnique({
      where: {
        id,
      },
    });

    if (!author) {
      throw new NotFoundException('Author not found');
    }

    return {
      message: 'Author found successfully',
      data: author,
    };
  }

  async update(id: string, updateAuthorDto: UpdateAuthorDto) {
    try {
      const updatedAuthor = await this.prisma.author.update({
        where: {
          id,
        },
        data: updateAuthorDto,
      });
      return {
        message: 'Author updated successfully',
        data: updatedAuthor,
      };
    } catch (error) {
      if (error.code === 'P2025') {
        throw new NotFoundException('Author not found');
      }
      throw error;
    }
  }

  async remove(id: string) {
    try {
      await this.prisma.author.delete({
        where: {
          id,
        },
      });
      return {
        message: 'Author deleted successfully',
      };
    } catch (error) {
      if (error.code === 'P2025') {
        throw new NotFoundException('Author not found');
      }
      throw error;
    }
  }
}
