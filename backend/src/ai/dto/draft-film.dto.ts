import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class DraftFilmDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'Teks deskripsi film harus berupa string' })
  @IsNotEmpty({ message: 'Teks deskripsi film wajib diisi' })
  @MinLength(3, { message: 'Teks deskripsi film minimal 3 karakter' })
  @MaxLength(500, { message: 'Teks deskripsi film maksimal 500 karakter' })
  teks: string;
}
