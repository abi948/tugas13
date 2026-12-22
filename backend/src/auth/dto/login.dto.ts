import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class LoginDto {
  @IsString()
  @IsNotEmpty({ message: 'Username wajib diisi' })
  @MaxLength(100)
  username: string;

  @IsString()
  @IsNotEmpty({ message: 'Password wajib diisi' })
  @MaxLength(200)
  password: string;
}
