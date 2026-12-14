import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreatePlantDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name!: string;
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
