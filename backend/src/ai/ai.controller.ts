import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { AiService } from './ai.service';
import { RekomendasiDto } from './dto/rekomendasi.dto';

@UseGuards(AuthGuard) // endpoint AI memakai kuota API, jadi wajib login
@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('rekomendasi')
  async rekomendasi(@Body() dto: RekomendasiDto) {
    return {
      message: 'Berhasil membuat rekomendasi',
      data: await this.aiService.rekomendasi(dto.pertanyaan),
    };
  }
}
