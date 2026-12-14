import { IsOptional, IsString, MaxLength, IsNotEmpty } from 'class-validator';

export class UpdatePlantDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name?: string;
  @IsOptional()
  @IsString()
  @MaxLength(150)
  species?: string;
  @IsOptional()
  @IsString()
  description?: string;
  @IsOptional()
  @IsString()
  @MaxLength(255)
  location?: string;
}
