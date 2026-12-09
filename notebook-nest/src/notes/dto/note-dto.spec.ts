import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { CreateNoteDto } from './create-note.dto.js';
import { UpdateNoteDto } from './update-note.dto.js';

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

  it.each(['yellow', 'blue', 'green', 'pink', 'gray'])('accepts the supported color "%s"', async (color) => {
    expect(await invalidFields(CreateNoteDto, { title: 'Hello', color })).toEqual([]);
  });

  it('rejects an unsupported color (400)', async () => {
    expect(await invalidFields(CreateNoteDto, { title: 'Hello', color: 'purple' })).toContain('color');
  });

  it('rejects a hex value instead of a color id (400)', async () => {
    expect(await invalidFields(CreateNoteDto, { title: 'Hello', color: '#FCEDB0' })).toContain('color');
  });

  it('accepts pinned true or false', async () => {
    expect(await invalidFields(CreateNoteDto, { title: 'Hello', pinned: true })).toEqual([]);
    expect(await invalidFields(CreateNoteDto, { title: 'Hello', pinned: false })).toEqual([]);
  });

  it('rejects a pinned value that is not a boolean (400)', async () => {
    expect(await invalidFields(CreateNoteDto, { title: 'Hello', pinned: 'true' })).toContain('pinned');
    expect(await invalidFields(CreateNoteDto, { title: 'Hello', pinned: 1 })).toContain('pinned');
  });
});

describe('UpdateNoteDto', () => {
  it('accepts changing only the content', async () => {
    expect(await invalidFields(UpdateNoteDto, { content: 'New body' })).toEqual([]);
  });

  it('rejects an empty title (400)', async () => {
    expect(await invalidFields(UpdateNoteDto, { title: '' })).toContain('title');
  });

  it('accepts changing only pinned', async () => {
    expect(await invalidFields(UpdateNoteDto, { pinned: true })).toEqual([]);
  });

  it('accepts changing only the color', async () => {
    expect(await invalidFields(UpdateNoteDto, { color: 'pink' })).toEqual([]);
  });

  it('rejects an unsupported color (400)', async () => {
    expect(await invalidFields(UpdateNoteDto, { color: 'red' })).toContain('color');
  });
});
