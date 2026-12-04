import { ArrayMaxSize, ArrayUnique, IsArray, IsUUID } from 'class-validator';

export class GeneratePostDto {
  @IsUUID()
  clientId: string;

  @IsArray()
  @ArrayMaxSize(10)
  @ArrayUnique()
  @IsUUID(undefined, { each: true })
  photoIds: string[];
}
