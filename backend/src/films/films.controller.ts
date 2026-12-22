import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { FilmsService } from './films.service';
import { CreateFilmDto } from './dto/create-film.dto';
import { UpdateFilmDto } from './dto/update-film.dto';

@Controller('films')
export class FilmsController {
  constructor(private readonly filmsService: FilmsService) {}

  @Get()
  async findAll() {
    return {
      message: 'Berhasil mengambil data film',
      data: await this.filmsService.findAll(),
    };
  }

  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return {
      message: 'Berhasil mengambil detail film',
      data: await this.filmsService.findOne(id),
    };
  }

  @UseGuards(AuthGuard)
  @Post()
  async create(
    @Body() data: CreateFilmDto,
  ) {
    return {
      message: 'Berhasil menambahkan film',
      data: await this.filmsService.create(data),
    };
  }

  @UseGuards(AuthGuard)
  @Put(':id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() data: UpdateFilmDto,
  ) {
    return {
      message: 'Berhasil mengubah film',
      data: await this.filmsService.update(id, data),
    };
  }

  @UseGuards(AuthGuard)
  @Delete(':id')
  async remove(@Param('id', ParseIntPipe) id: number) {
    return {
      message: 'Berhasil menghapus film',
      data: await this.filmsService.remove(id),
    };
  }
}
