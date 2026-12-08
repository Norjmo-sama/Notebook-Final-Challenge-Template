import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Note, NoteDocument } from './schemas/note.schema.js';

@Injectable()
export class NotesService {
  // Nest hands us the Mongoose model for the "notes" collection
  constructor(@InjectModel(Note.name) private readonly noteModel: Model<NoteDocument>) {}
}