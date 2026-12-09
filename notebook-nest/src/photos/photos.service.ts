import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Photo, PhotoDocument } from './schemas/photo.schema.js';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Injectable()
export class PhotosService {
  constructor(@InjectModel(Photo.name) private readonly photoModel: Model<PhotoDocument>) {}

  async create(owner: string, data: Buffer, contentType: string): Promise<string> {
    const photo = await this.photoModel.create({ owner, data, contentType, size: data.length });
    return photo._id;
  }

  async find(id: string): Promise<PhotoDocument> {
    if (!UUID_PATTERN.test(id)) throw new NotFoundException('Photo not found');
    const photo = await this.photoModel.findById(id).exec();
    if (!photo) throw new NotFoundException('Photo not found');
    return photo;
  }

  async delete(id: string): Promise<void> {
    await this.photoModel.deleteOne({ _id: id }).exec();
  }
}
