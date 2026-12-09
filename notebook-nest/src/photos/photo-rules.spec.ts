import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { assertValidPhoto, type UploadedPhoto } from './photo-rules.js';

const upload = (bytes: number[], mimetype = 'image/jpeg'): UploadedPhoto => {
  const buffer = Buffer.from([...bytes, ...new Array(16).fill(0)]);
  return { buffer, mimetype, size: buffer.length };
};

describe('assertValidPhoto', () => {
  it('accepts a JPEG', () => {
    expect(assertValidPhoto(upload([0xff, 0xd8, 0xff, 0xe0]))).toBe('image/jpeg');
  });

  it('accepts a PNG', () => {
    expect(assertValidPhoto(upload([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 'image/png'))).toBe('image/png');
  });

  it('accepts a WebP', () => {
    const webp = [...Buffer.from('RIFF'), 0, 0, 0, 0, ...Buffer.from('WEBP')];
    expect(assertValidPhoto(upload(webp, 'image/webp'))).toBe('image/webp');
  });

  it('rejects a missing file (400)', () => {
    expect(() => assertValidPhoto(undefined)).toThrow(BadRequestException);
  });

  it('rejects an empty file (400)', () => {
    expect(() => assertValidPhoto({ buffer: Buffer.alloc(0), mimetype: 'image/jpeg', size: 0 })).toThrow(
      BadRequestException,
    );
  });

  it('rejects a text file pretending to be an image (400)', () => {
    expect(() => assertValidPhoto(upload([...Buffer.from('hello world')], 'image/jpeg'))).toThrow(BadRequestException);
  });

  it('rejects a GIF (400)', () => {
    expect(() => assertValidPhoto(upload([...Buffer.from('GIF89a')], 'image/gif'))).toThrow(BadRequestException);
  });
});
