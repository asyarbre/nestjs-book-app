import { IsString, IsOptional, IsArray, IsNotEmpty } from 'class-validator';

export class CreateBookDto {
  @IsString()
  @IsNotEmpty()
  title: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsNotEmpty()
  publisherId: string;

  @IsArray()
  @IsOptional()
  authorIds?: string[];

  @IsArray()
  @IsOptional()
  categoryIds?: string[];

  @IsString()
  @IsOptional()
  thumbnail?: string;
}
