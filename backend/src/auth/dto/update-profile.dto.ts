import { IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';

export class UpdateProfileDto {
  @IsOptional() @IsString() @MinLength(3) @MaxLength(40)
  username?: string;

  @IsOptional() @IsInt() @Min(0) @Max(999)
  raceNumber?: number | null;

  @IsOptional() @IsString() @MaxLength(60)
  team?: string | null;

  @IsOptional() @IsString() @MaxLength(80)
  favoriteCar?: string | null;

  @IsOptional() @IsString() @MaxLength(60)
  favoriteGame?: string | null;

  @IsOptional() @IsString() @MaxLength(200)
  bio?: string | null;

  @IsOptional() @IsString() @MaxLength(20)
  avatarPreset?: string | null;
}
