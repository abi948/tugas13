import { Body, Controller, Post } from '@nestjs/common';
import { AiService } from './ai.service';
import { RekomendasiDto } from './dto/rekomendasi.dto';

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
