import { IsEnum, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { ConversationStatus } from '../../../generated/prisma/client.js';

export class UpdateConversationDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  title?: string;

  @IsOptional()
  @IsEnum(ConversationStatus)
  status?: ConversationStatus;
}
