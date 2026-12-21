import {
  BadGatewayException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import Anthropic from '@anthropic-ai/sdk';
import { PrismaService } from '../prisma/prisma.service';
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
  private client: Anthropic | null = null;

  constructor(private readonly prisma: PrismaService) {}

  /** Dibuat lazy supaya server tetap bisa start tanpa API key. */
  protected getClient(): Anthropic {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      throw new ServiceUnavailableException(
        'Fitur AI belum aktif: ANTHROPIC_API_KEY belum diisi di backend/.env',
      );
    }
    this.client ??= new Anthropic({ apiKey });
    return this.client;
  }

  async rekomendasi(pertanyaan: string): Promise<HasilRekomendasi> {
    const client = this.getClient();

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
      const res = await client.messages.create({
        model: process.env.ANTHROPIC_MODEL ?? 'claude-sonnet-5-5',
        max_tokens: 1000,
        system: REKOMENDASI_SYSTEM_PROMPT,
        messages: [
          { role: 'user', content: buildRekomendasiPrompt(formatKatalog(urut), pertanyaan) },
        ],
      });
      teks = res.content
        .map((b) => (b.type === 'text' ? b.text : ''))
        .join('')
        .trim();
    } catch (err) {
      this.logger.error(`Panggilan Claude gagal: ${(err as Error).message}`);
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
