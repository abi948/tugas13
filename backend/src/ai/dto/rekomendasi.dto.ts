import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class RekomendasiDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: 'Pertanyaan wajib diisi' })
  @MaxLength(300, { message: 'Pertanyaan maksimal 300 karakter' })
  pertanyaan: string;
}
