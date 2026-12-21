import { IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';

export class LapDraftDto {
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/)
  @MaxLength(500)
  text: string;
}
