import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';

@Injectable()
export class FileService {
  private readonly logger = new Logger(FileService.name);

  constructor(private readonly configService: ConfigService) {}

  async saveFile(
    file: Express.Multer.File,
    directory: string,
    organizationId: string,
  ): Promise<string> {
    try {
      const uploadDir = path.join(process.cwd(), 'uploads', organizationId, directory);
      
      // Create directory if it doesn't exist
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }

      // Generate unique filename
      const timestamp = Date.now();
      const hash = crypto.createHash('md5').update(file.buffer).digest('hex');
      const extension = path.extname(file.originalname);
      const filename = `${timestamp}-${hash}${extension}`;
      
      const filePath = path.join(uploadDir, filename);
      
      // Write file
      fs.writeFileSync(filePath, file.buffer);
      
      this.logger.log(`File saved: ${filePath}`);
      
      return filename;
    } catch (error) {
      this.logger.error(`Error saving file: ${error.message}`);
      throw error;
    }
  }

  async deleteFile(filename: string, directory: string, organizationId: string): Promise<void> {
    try {
      const filePath = path.join(process.cwd(), 'uploads', organizationId, directory, filename);
      
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        this.logger.log(`File deleted: ${filePath}`);
      }
    } catch (error) {
      this.logger.error(`Error deleting file: ${error.message}`);
      throw error;
    }
  }

  getFileUrl(filename: string, directory: string, organizationId: string): string {
    const baseUrl = this.configService.get<string>('APP_URL', 'http://localhost:3000');
    return `${baseUrl}/uploads/${organizationId}/${directory}/${filename}`;
  }

  async validateFile(file: Express.Multer.File, allowedTypes: string[], maxSize: number): Promise<boolean> {
    // Check file type
    if (!allowedTypes.includes(file.mimetype)) {
      throw new Error(`File type ${file.mimetype} is not allowed`);
    }

    // Check file size
    if (file.size > maxSize) {
      throw new Error(`File size ${file.size} exceeds maximum allowed size ${maxSize}`);
    }

    return true;
  }

  async getFileInfo(filePath: string): Promise<{ size: number; mimeType: string; extension: string }> {
    try {
      const stats = fs.statSync(filePath);
      const extension = path.extname(filePath);
      const mimeType = this.getMimeType(extension);
      
      return {
        size: stats.size,
        mimeType,
        extension,
      };
    } catch (error) {
      this.logger.error(`Error getting file info: ${error.message}`);
      throw error;
    }
  }

  private getMimeType(extension: string): string {
    const mimeTypes: Record<string, string> = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.gif': 'image/gif',
      '.pdf': 'application/pdf',
      '.doc': 'application/msword',
      '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      '.xls': 'application/vnd.ms-excel',
      '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      '.txt': 'text/plain',
      '.csv': 'text/csv',
    };

    return mimeTypes[extension.toLowerCase()] || 'application/octet-stream';
  }
} 