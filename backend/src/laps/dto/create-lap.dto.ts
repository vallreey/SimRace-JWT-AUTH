import { IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class CreateLapDto {
  @IsString() @IsNotEmpty() @MaxLength(50)
  game: string;

  @IsString() @IsNotEmpty() @MaxLength(80)
  track: string;

  @IsString() @IsNotEmpty() @MaxLength(80)
  car: string;

  @IsInt() @Min(1) @Max(3_600_000)
  lapTimeMs: number;

  @IsOptional() @IsString() @MaxLength(500)
  notes?: string;
}
