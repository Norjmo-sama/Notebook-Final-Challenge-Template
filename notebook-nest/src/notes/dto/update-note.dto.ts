import { IsBoolean, IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { NOTE_COLORS, type NoteColor } from '../note-colors.js';

export class UpdateNoteDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Title cannot be empty' })
  @MaxLength(200)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20000)
  content?: string;

  @IsOptional()
  @IsIn(NOTE_COLORS, { message: `color must be one of: ${NOTE_COLORS.join(', ')}` })
  color?: NoteColor;

  @IsOptional()
  @IsBoolean()
  pinned?: boolean;
}
