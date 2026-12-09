import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { DEFAULT_NOTE_COLOR, NOTE_COLORS, type NoteColor } from '../note-colors.js';

// timestamps: true adds createdAt and updatedAt automatically
@Schema({ timestamps: true })
export class Note {

  @Prop({ required: true, index: true })
  owner: string;

  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ default: '' })
  content: string;

  @Prop({ type: String, enum: NOTE_COLORS, default: DEFAULT_NOTE_COLOR })
  color: NoteColor;

  @Prop({ default: false })
  pinned: boolean;

  @Prop({ type: String, default: null })
  photoId: string | null;

  createdAt: Date;
  updatedAt: Date;
}

export type NoteDocument = HydratedDocument<Note>;
export const NoteSchema = SchemaFactory.createForClass(Note);
