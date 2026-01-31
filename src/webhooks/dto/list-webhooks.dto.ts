import { IsOptional, IsString, IsInt, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

export class ListWebhooksDto {
    @IsOptional()
    @IsInt()
    @Min(1)
    @Max(200)
    @Type(() => Number)
    limit?: number = 50;

    @IsOptional()
    @IsString()
    cursor?: string;

    @IsOptional()
    @IsString()
    source?: string;

    @IsOptional()
    @IsString()
    event?: string;

    // Allow api_key query param for authentication (processed by guard, not used here)
    @IsOptional()
    @IsString()
    api_key?: string;
}
