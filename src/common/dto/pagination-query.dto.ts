import { IsInt, IsNotEmpty, IsOptional } from 'class-validator';

export class PaginationQueryDto {
  @IsInt()
  @IsOptional()
  @IsNotEmpty()
  page?: number;

  @IsInt()
  @IsOptional()
  @IsNotEmpty()
  limit?: number;
}
