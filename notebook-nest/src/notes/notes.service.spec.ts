import { NotFoundException } from '@nestjs/common';
import type { Model } from 'mongoose';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NotesService } from './notes.service.js';
import type { NoteDocument } from './schemas/note.schema.js';

const OWNER = 'user-123';
const NOTE_ID = '507f1f77bcf86cd799439011';
const note = { _id: NOTE_ID, owner: OWNER, title: 'Title', content: 'Body' };

const query = <T>(result: T) => ({ exec: vi.fn().mockResolvedValue(result) });

function createFakeModel() {
  return {
    create: vi.fn(),
    find: vi.fn(),
    findOne: vi.fn(),
    findOneAndUpdate: vi.fn(),
    findOneAndDelete: vi.fn(),
  };
}

describe('NotesService', () => {
  let model: ReturnType<typeof createFakeModel>;
  let service: NotesService;

  beforeEach(() => {
    model = createFakeModel();
    service = new NotesService(model as unknown as Model<NoteDocument>);
  });

  describe('create', () => {
    it('saves the note with the logged-in user as owner', async () => {
      model.create.mockResolvedValue(note);

      await service.create(OWNER, { title: 'Title', content: 'Body' });

      expect(model.create).toHaveBeenCalledWith({ title: 'Title', content: 'Body', owner: OWNER });
    });
  });

  describe('findAll', () => {
    it("only searches the user's own notes, pinned first then newest", async () => {
      const sort = vi.fn().mockReturnValue(query([note]));
      model.find.mockReturnValue({ sort });

      const result = await service.findAll(OWNER);

      expect(model.find).toHaveBeenCalledWith({ owner: OWNER });
      expect(sort).toHaveBeenCalledWith({ pinned: -1, updatedAt: -1 });
      expect(result).toEqual([note]);
    });
  });

  describe('findOne', () => {
    it('returns the note when the user owns it', async () => {
      model.findOne.mockReturnValue(query(note));

      const result = await service.findOne(NOTE_ID, OWNER);

      expect(model.findOne).toHaveBeenCalledWith({ _id: NOTE_ID, owner: OWNER });
      expect(result).toEqual(note);
    });

    it("throws 404 when the note doesn't exist or belongs to someone else", async () => {
      model.findOne.mockReturnValue(query(null));

      await expect(service.findOne(NOTE_ID, 'someone-else')).rejects.toBeInstanceOf(NotFoundException);
    });

    it('throws 404 for a malformed id without querying the database', async () => {
      await expect(service.findOne('not-an-id', OWNER)).rejects.toBeInstanceOf(NotFoundException);
      expect(model.findOne).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it("only updates the user's own note and returns the new version", async () => {
      const updated = { ...note, title: 'New title' };
      model.findOneAndUpdate.mockReturnValue(query(updated));

      const result = await service.update(NOTE_ID, OWNER, { title: 'New title' });

      expect(model.findOneAndUpdate).toHaveBeenCalledWith(
        { _id: NOTE_ID, owner: OWNER },
        { $set: { title: 'New title' } },
        expect.objectContaining({ returnDocument: 'after' }),
      );
      expect(result).toEqual(updated);
    });

    it('only changes the fields that were sent (pinning keeps title, content and color)', async () => {
      model.findOneAndUpdate.mockReturnValue(query({ ...note, pinned: true }));

      await service.update(NOTE_ID, OWNER, { pinned: true, title: undefined, color: undefined });

      expect(model.findOneAndUpdate).toHaveBeenCalledWith(
        { _id: NOTE_ID, owner: OWNER },
        { $set: { pinned: true } },
        expect.anything(),
      );
    });

    it('can change the color', async () => {
      model.findOneAndUpdate.mockReturnValue(query({ ...note, color: 'blue' }));

      await service.update(NOTE_ID, OWNER, { color: 'blue' });

      expect(model.findOneAndUpdate).toHaveBeenCalledWith(
        { _id: NOTE_ID, owner: OWNER },
        { $set: { color: 'blue' } },
        expect.anything(),
      );
    });

    it("throws 404 when updating a note that isn't the user's", async () => {
      model.findOneAndUpdate.mockReturnValue(query(null));

      await expect(service.update(NOTE_ID, 'someone-else', { title: 'x' })).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('remove', () => {
    it("deletes the user's own note", async () => {
      model.findOneAndDelete.mockReturnValue(query(note));

      await expect(service.remove(NOTE_ID, OWNER)).resolves.toBeUndefined();
      expect(model.findOneAndDelete).toHaveBeenCalledWith({ _id: NOTE_ID, owner: OWNER });
    });

    it("throws 404 when deleting a note that isn't the user's", async () => {
      model.findOneAndDelete.mockReturnValue(query(null));

      await expect(service.remove(NOTE_ID, 'someone-else')).rejects.toBeInstanceOf(NotFoundException);
    });
  });
});
