import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import { PhotosService } from '../photos/photos.service.js';
import { CreateNoteDto } from './dto/create-note.dto.js';
import { UpdateNoteDto } from './dto/update-note.dto.js';
import { Note, NoteDocument } from './schemas/note.schema.js';

@Injectable()
export class NotesService {
  
  constructor(
    @InjectModel(Note.name) private readonly noteModel: Model<NoteDocument>,
    private readonly photosService: PhotosService,
  ) {}

  create(owner: string, dto: CreateNoteDto): Promise<NoteDocument> {
    return this.noteModel.create({ ...dto, owner });
  }

  findAll(owner: string): Promise<NoteDocument[]> {
    return this.noteModel.find({ owner }).sort({ pinned: -1, updatedAt: -1 }).exec();
  }

  async findOne(id: string, owner: string): Promise<NoteDocument> {
    this.assertValidId(id);
    const note = await this.noteModel.findOne({ _id: id, owner }).exec();
    if (!note) throw new NotFoundException('Note not found');
    return note;
  }

  async update(id: string, owner: string, dto: UpdateNoteDto): Promise<NoteDocument> {
    this.assertValidId(id);
    const changes = Object.fromEntries(Object.entries(dto).filter(([, value]) => value !== undefined));
    const note = await this.noteModel
      .findOneAndUpdate({ _id: id, owner }, { $set: changes }, { returnDocument: 'after', runValidators: true })
      .exec();
    if (!note) throw new NotFoundException('Note not found');
    return note;
  }

  async remove(id: string, owner: string): Promise<void> {
    this.assertValidId(id);
    const note = await this.noteModel.findOneAndDelete({ _id: id, owner }).exec();
    if (!note) throw new NotFoundException('Note not found');

    if (note.photoId) await this.photosService.delete(note.photoId);
  }


  async setPhoto(id: string, owner: string, data: Buffer, contentType: string): Promise<NoteDocument> {
    const note = await this.findOne(id, owner);
    const oldPhotoId = note.photoId;

    note.photoId = await this.photosService.create(owner, data, contentType);
    await note.save();

    if (oldPhotoId) await this.photosService.delete(oldPhotoId);
    return note;
  }

  async removePhoto(id: string, owner: string): Promise<NoteDocument> {
    const note = await this.findOne(id, owner);
    if (note.photoId) {
      await this.photosService.delete(note.photoId);
      note.photoId = null;
      await note.save();
    }
    return note;
  }

  private assertValidId(id: string): void {
    if (!isValidObjectId(id)) throw new NotFoundException('Note not found');
  }
}
