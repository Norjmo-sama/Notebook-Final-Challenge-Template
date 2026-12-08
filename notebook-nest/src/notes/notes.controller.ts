import { Controller, UseGuards } from '@nestjs/common';
import { FirebaseAuthGuard } from '../auth/firebase-auth.guard.js';
import { NotesService } from './notes.service.js';

// Every route in this controller starts with /notes and requires a valid Firebase token
@Controller('notes')
@UseGuards(FirebaseAuthGuard)
export class NotesController {
  constructor(private readonly notesService: NotesService) {}
}