import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { CreateNoteDto } from './create-note.dto.js';
import { UpdateNoteDto } from './update-note.dto.js';

/** Runs the same checks the ValidationPipe runs; returns the names of the invalid fields. */
async function invalidFields(dtoClass: new () => object, body: object) {
  const errors = await validate(plainToInstance(dtoClass, body));
  return errors.map((error) => error.property);
}

describe('CreateNoteDto', () => {
  it('accepts a title and content', async () => {
    expect(await invalidFields(CreateNoteDto, { title: 'Hello', content: 'World' })).toEqual([]);
  });

  it('accepts a title with no content', async () => {
    expect(await invalidFields(CreateNoteDto, { title: 'Hello' })).toEqual([]);
  });

  it('rejects a missing title (400)', async () => {
    expect(await invalidFields(CreateNoteDto, { content: 'No title' })).toContain('title');
  });

  it('rejects an empty title (400)', async () => {
    expect(await invalidFields(CreateNoteDto, { title: '' })).toContain('title');
  });

  it('rejects a title that is not text (400)', async () => {
    expect(await invalidFields(CreateNoteDto, { title: 5 })).toContain('title');
  });

  it('rejects a title longer than 200 characters (400)', async () => {
    expect(await invalidFields(CreateNoteDto, { title: 'a'.repeat(201) })).toContain('title');
  });
});

describe('UpdateNoteDto', () => {
  it('accepts changing only the content', async () => {
    expect(await invalidFields(UpdateNoteDto, { content: 'New body' })).toEqual([]);
  });

  it('rejects an empty title (400)', async () => {
    expect(await invalidFields(UpdateNoteDto, { title: '' })).toContain('title');
  });
});
