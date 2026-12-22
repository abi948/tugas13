import { Module } from '@nestjs/common';
import { FilmsModule } from './films/films.module';
import { AiModule } from './ai/ai.module';
import { AuthModule } from './auth/auth.module';

@Module({
  imports: [AuthModule, FilmsModule, AiModule],
})
export class AppModule {}
