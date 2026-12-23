import { PaginationQueryDto } from '../../common/dto/pagination-query.dto.js';
import { IsBoolean, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class FindAllEventsQueryDto extends PaginationQueryDto {
  @IsString()
  @IsOptional()
  @IsNotEmpty()
  search?: string;

  @IsString()
  @IsOptional()
  @IsNotEmpty()
  city?: string;

  @IsBoolean()
  @IsOptional()
  @IsNotEmpty()
  withDetails?: boolean;
}
