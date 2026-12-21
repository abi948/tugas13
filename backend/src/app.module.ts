import { Module } from '@nestjs/common';
import { FilmsModule } from './films/films.module';
import { AiModule } from './ai/ai.module';

@Module({
  imports: [FilmsModule, AiModule],
})
export class AppModule {}
