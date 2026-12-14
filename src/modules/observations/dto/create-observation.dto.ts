import { IsDateString, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateObservationDto {
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;
  @IsOptional()
  @IsDateString()
  capturedAt?: string;
}
