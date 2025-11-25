import OpenAI from 'openai';
import { settingsService } from './settings.service';

/**
 * AI 服务类
 * 封装 Qwen 的 vision 和 embedding 功能
 */
class AIService {
    private client: OpenAI;

    constructor() {
        // 初始化 OpenAI 客户端，使用 Qwen 的兼容接口
        this.client = this.createClient();
    }

    /**
     * 创建 OpenAI 客户端
     */
    private createClient(): OpenAI {
        const apiKey = settingsService.getDashScopeApiKey();
        return new OpenAI({
            apiKey: apiKey || '',
            baseURL: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
        });
    }

    /**
     * 更新 API Key（当用户在设置中修改时调用）
     */
    updateApiKey(): void {
        this.client = this.createClient();
        console.log('[AIService] API Key updated');
    }

    /**
     * 使用 qwen3-vl-plus 为图片生成 caption
     * @param imagePath 图片的本地路径或 URL
     * @returns caption 文本
     */
    async generateImageCaption(imagePath: string): Promise<string> {
        try {
            // 将本地图片转换为 base64
            const imageUrl = this.prepareImageUrl(imagePath);

            const response = await this.client.chat.completions.create({
                model: 'qwen3-vl-plus',
                messages: [
                    {
                        role: 'user',
                        content: [
                            {
                                type: 'image_url',
                                image_url: {
                                    url: imageUrl,
                                },
                            },
                            {
                                type: 'text',
                                text: '请详细描述这张图片的内容，包括主要对象、场景、颜色、氛围等。用中文回答。',
                            },
                        ],
                    },
                ],
            });

            const caption = response.choices[0]?.message?.content || '';
            return caption;
        } catch (error) {
            console.error('[AIService] Error generating image caption:', error);
            throw new Error('Failed to generate image caption');
        }
    }

    /**
     * 使用 text-embedding-v4 生成文本的 embedding 向量
     * @param text 要嵌入的文本
     * @returns embedding 向量（浮点数数组）
     */
    async generateTextEmbedding(text: string): Promise<number[]> {
        try {
            const response = await this.client.embeddings.create({
                model: 'text-embedding-v4',
                input: text,
                encoding_format: 'float',
            });

            const embedding = response.data[0]?.embedding || [];
            return embedding;
        } catch (error) {
            console.error('[AIService] Error generating text embedding:', error);
            throw new Error('Failed to generate text embedding');
        }
    }

    /**
     * 准备图片 URL（支持本地文件和远程 URL）
     */
    private prepareImageUrl(imagePath: string): string {
        // 如果是 URL，直接返回
        if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
            return imagePath;
        }

        // 如果是本地文件，转换为 base64 data URL
        const fs = require('fs');
        const path = require('path');

        if (!fs.existsSync(imagePath)) {
            throw new Error(`Image file not found: ${imagePath}`);
        }

        const imageBuffer = fs.readFileSync(imagePath);
        const base64Image = imageBuffer.toString('base64');
        const ext = path.extname(imagePath).toLowerCase();

        // 确定 MIME 类型
        const mimeTypes: Record<string, string> = {
            '.jpg': 'image/jpeg',
            '.jpeg': 'image/jpeg',
            '.png': 'image/png',
            '.gif': 'image/gif',
            '.webp': 'image/webp',
            '.bmp': 'image/bmp',
        };

        const mimeType = mimeTypes[ext] || 'image/jpeg';
        return `data:${mimeType};base64,${base64Image}`;
    }

    /**
     * 批量生成文本 embeddings
     * @param texts 文本数组
     * @returns embeddings 数组
     */
    async generateTextEmbeddings(texts: string[]): Promise<number[][]> {
        try {
            const response = await this.client.embeddings.create({
                model: 'text-embedding-v4',
                input: texts,
                encoding_format: 'float',
            });

            return response.data.map((item) => item.embedding);
        } catch (error) {
            console.error('[AIService] Error generating text embeddings:', error);
            throw new Error('Failed to generate text embeddings');
        }
    }
}

// 导出单例实例
export const aiService = new AIService();
