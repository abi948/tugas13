import { Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsString, Max, MaxLength, Min } from 'class-validator';

export class CreateFilmDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  judul: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  genre: string;

  @Type(() => Number)
  @IsInt()
  @Min(1888)
  @Max(2100)
  tahun: number;
}
