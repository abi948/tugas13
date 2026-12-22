import {
  BadGatewayException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { generateText, readAiConfig } from './llm.client';
import { buildRekomendasiPrompt, REKOMENDASI_SYSTEM_PROMPT } from './ai.prompts';
import {
  ekstrakJson,
  formatKatalog,
  HasilRekomendasi,
  validasiRekomendasi,
} from './ai.utils';

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(private readonly prisma: PrismaService) {}

  /** Satu-satunya titik yang memanggil provider AI (mudah di-override saat test). */
  protected callLlm(system: string, user: string): Promise<string> {
    return generateText(readAiConfig(), { system, user });
  }

  async rekomendasi(pertanyaan: string): Promise<HasilRekomendasi> {
    readAiConfig(); // gagal cepat (503) bila AI belum dikonfigurasi, sebelum menyentuh database

    const films = await this.prisma.film.findMany({ orderBy: { id: 'asc' } });
    if (films.length === 0) {
      return { ringkasan: 'Katalog masih kosong. Tambahkan film terlebih dahulu.', rekomendasi: [] };
    }

    // Prioritaskan film yang judul/genre/tahunnya menyentuh kata di pertanyaan,
    // lalu lengkapi dengan film lain, agar katalog besar tetap muat di prompt.
    const kata = pertanyaan.toLowerCase().split(/\s+/).filter((k) => k.length > 2);
    const skor = (f: { judul: string; genre: string; tahun: number }) =>
      kata.filter((k) => `${f.judul} ${f.genre} ${f.tahun}`.toLowerCase().includes(k)).length;
    const urut = [...films].sort((a, b) => skor(b) - skor(a));

    let teks: string;
    try {
      teks = await this.callLlm(
        REKOMENDASI_SYSTEM_PROMPT,
        buildRekomendasiPrompt(formatKatalog(urut), pertanyaan),
      );
    } catch (err) {
      this.logger.error(`Panggilan provider AI gagal: ${(err as Error).message}`);
      throw new BadGatewayException('Layanan AI sedang tidak dapat dihubungi. Coba lagi nanti.');
    }

    try {
      return validasiRekomendasi(ekstrakJson(teks), films);
    } catch (err) {
      this.logger.error(`Balasan AI tidak valid: ${(err as Error).message}`);
      throw new BadGatewayException('Balasan AI tidak dapat dibaca. Coba ulangi pertanyaan.');
    }
  }
}
