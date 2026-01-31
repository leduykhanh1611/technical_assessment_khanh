import { IsString, IsNotEmpty, MaxLength, IsObject } from 'class-validator';

export class CreateWebhookDto {
    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    source!: string;

    @IsString()
    @IsNotEmpty()
    @MaxLength(150)
    event!: string;

    @IsObject()
    @IsNotEmpty()
    payload!: Record<string, unknown>;
}
