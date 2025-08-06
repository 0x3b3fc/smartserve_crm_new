import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  HttpStatus,
  HttpCode,
  Query,
} from '@nestjs/common';
import { ToysService } from './toys.service';
import { CreateToyDto } from './dto/create-toy.dto';
import { UpdateToyDto } from './dto/update-toy.dto';
import { I18nService } from 'nestjs-i18n';
import { I18nTranslations } from 'src/i18n/types/i18n.generated';

@Controller('toys')
export class ToysController {
  constructor(
    private readonly toysService: ToysService,
    private readonly i18n: I18nService<I18nTranslations>,
  ) {}

  @Post()
  async create(@Body() createToyDto: CreateToyDto) {
    const toy = await this.toysService.create(createToyDto);
    return {
      success: true,
      message: this.i18n.translate('toys.create.success'),
      data: toy,
    };
  }

  @Get()
  async findAll() {
    const toys = await this.toysService.findAll();
    return {
      success: true,
      message: this.i18n.translate('toys.get.all'),
      data: toys,
    };
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    try {
      const toy = await this.toysService.findOne(+id);
      return {
        success: true,
        message: this.i18n.translate('toys.get.one'),
        data: toy,
      };
    } catch (error) {
      return {
        success: false,
        message: "this.i18n.translate('toys.find.not_found')",
        error: error.message,
      };
    }
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() updateToyDto: UpdateToyDto) {
    try {
      const toy = await this.toysService.update(+id, updateToyDto);
      return {
        success: true,
        message: "this.i18n.translate('toys.update.success')",
        data: toy,
      };
    } catch (error) {
      return {
        success: false,
        message: this.i18n.translate('toys.update.error'),
        error: error.message,
      };
    }
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  async remove(@Param('id') id: string) {
    try {
      await this.toysService.remove(+id);
      return {
        success: true,
        message: this.i18n.translate('toys.delete.success'),
      };
    } catch (error) {
      return {
        success: false,
        message: this.i18n.translate('toys.delete.error'),
        error: error.message,
      };
    }
  }

  @Get('category/:category')
  async findByCategory(@Param('category') category: string) {
    const toys = await this.toysService.findByCategory(category);
    if (toys.length > 0) {
      return {
        success: true,
        message: this.i18n.translate('toys.category.found'),
        data: toys,
      };
    } else {
      return {
        success: false,
        message: this.i18n.translate('toys.category.not_found'),
        data: [],
      };
    }
  }
}
