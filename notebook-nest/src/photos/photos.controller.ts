import { Controller, Get, Header, Param, StreamableFile } from '@nestjs/common';
import { PhotosService } from './photos.service.js';

@Controller('photos')
export class PhotosController {
  constructor(private readonly photosService: PhotosService) {}

  @Get(':id')

  @Header('Cache-Control', 'private, max-age=31536000, immutable')
  async getPhoto(@Param('id') id: string): Promise<StreamableFile> {
    const photo = await this.photosService.find(id);
    return new StreamableFile(photo.data, { type: photo.contentType, length: photo.size });
  }
}
