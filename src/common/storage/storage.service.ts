import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile, unlink } from 'node:fs/promises';
import { resolve, basename } from 'node:path';

const MIME_EXTENSIONS: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

@Injectable()
export class StorageService {
  private readonly uploadDirectory = resolve(process.cwd(), 'uploads', 'plants');

  async saveImage(buffer: Buffer, mimeType: string): Promise<string> {
    const extension = MIME_EXTENSIONS[mimeType];

    if (!extension) {
      throw new InternalServerErrorException('Unsupported image MIME type');
    }

    await mkdir(this.uploadDirectory, { recursive: true });

    const filename = `${randomUUID()}.${extension}`;
    const filePath = resolve(this.uploadDirectory, filename);

    await writeFile(filePath, buffer, { flag: 'wx' });

    return `plants/${filename}`;
  }

  async deleteImage(key: string): Promise<void> {
    if (!/^plants\/[0-9a-f-]+\.(jpg|png|webp)$/i.test(key)) {
      throw new InternalServerErrorException('Invalid storage key');
    }

    const filename = basename(key);
    const filePath = resolve(this.uploadDirectory, filename);

    try {
      await unlink(filePath);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        throw error;
      }
    }
  }
}
