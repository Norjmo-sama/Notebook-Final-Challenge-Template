import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PhotosModule } from '../photos/photos.module.js';
import { Note, NoteSchema } from './schemas/note.schema.js';
import { NotesController } from './notes.controller.js';
import { NotesService } from './notes.service.js';

@Module({
  // Registers the Note schema so the service can inject the Note model
  imports: [MongooseModule.forFeature([{ name: Note.name, schema: NoteSchema }]), PhotosModule],
  controllers: [NotesController],
  providers: [NotesService],
})
export class NotesModule {}