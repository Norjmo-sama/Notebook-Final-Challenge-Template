import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

// timestamps: true adds createdAt and updatedAt automatically
@Schema({ timestamps: true })
export class Note {
  
  @Prop({ required: true, index: true })
  owner: string;

  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ default: '' })
  content: string;

  createdAt: Date;
  updatedAt: Date;
}

export type NoteDocument = HydratedDocument<Note>;
export const NoteSchema = SchemaFactory.createForClass(Note);