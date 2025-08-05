import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { LoginDto } from './dto/login.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import * as bcrypt from 'bcryptjs';
import { CreateUserDto } from './dto/register.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async login(loginDto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: {
        email: loginDto.email,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (
      loginDto.password &&
      !bcrypt.compareSync(loginDto.password, user.password)
    ) {
      throw new UnauthorizedException('Invalid password');
    }

    return {
      access_token: this.jwtService.sign({
        user_id: user.id,
        email: user.email,
        is_admin: user.isAdmin,
      }),
    };
  }

  async register(registerDto: CreateUserDto) {
    const user = await this.prisma.user.findFirst({
      where: {
        email: registerDto.email,
      },
    });

    if (user) {
      throw new BadRequestException('User already exists');
    }

    const hashedPassword = bcrypt.hashSync(registerDto.password, 10);

    const newUser = { ...registerDto, password: hashedPassword };

    const createdUser = await this.prisma.user.create({
      data: newUser,
      select: {
        id: true,
        name: true,
        email: true,
        isAdmin: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return createdUser;
  }
}
