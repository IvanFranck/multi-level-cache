import { IsDateString, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class UpdateEventDto {
  @IsString()
  @IsOptional()
  @IsNotEmpty()
  name?: string;

  @IsString()
  @IsOptional()
  @IsNotEmpty()
  description?: string;

  @IsDateString()
  @IsOptional()
  @IsNotEmpty()
  date?: Date;
}
