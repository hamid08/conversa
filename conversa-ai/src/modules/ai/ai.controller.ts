import { Body, Controller, Inject, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AI_PROVIDER, type AiProvider } from '@app/ai/interfaces/ai-provider.interface';
import { GenerateAiResponseDto } from './dto/generate-ai-response.dto';

@ApiTags('AI')
@ApiBearerAuth('Service-Token')
@Controller('ai')
export class AiController {
    constructor(
        @Inject(AI_PROVIDER)
        private readonly aiProvider: AiProvider,
    ) { }

    @Post('generate')
    @ApiOperation({ summary: 'Generate an AI response' })
    @ApiResponse({ status: 200, description: 'AI response generated successfully.' })
    async generateResponse(
        @Body() dto: GenerateAiResponseDto,
    ): Promise<{ content: string }> {
        const content = await this.aiProvider.generateResponse(
            dto.history,
            dto.model ?? null,
        );

        return { content };
    }
}