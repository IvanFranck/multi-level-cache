import { IsInt, IsNotEmpty, IsOptional, Max } from 'class-validator';

export class PaginationQueryDto {
  @IsInt()
  @IsOptional()
  @IsNotEmpty()
  page?: number;

  @IsInt()
  @IsOptional()
  @IsNotEmpty()
  @Max(100)
  limit?: number;
}
