import { IsEnum, IsOptional, IsString, IsObject, MaxLength, MinLength } from 'class-validator';
import { ConversationStatus } from '../../../generated/prisma/client.js';
import { Prisma } from '../../../generated/prisma/client.js';

export class UpdateConversationDto {
  @IsOptional()
  @IsObject()
  metadata?: Prisma.InputJsonValue;
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  title?: string;
  @IsOptional()
  @IsEnum(ConversationStatus)
  status?: ConversationStatus;
}
