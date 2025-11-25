import { IndexFlatL2 } from 'faiss-node';
import { app } from 'electron';
import path from 'node:path';
import fs from 'node:fs';

/**
 * 向量索引管理器
 * 使用 Faiss 进行向量搜索
 */
export class VectorIndexManager {
    private index: IndexFlatL2 | null = null;
    private assetIdMap: Map<number, number> = new Map(); // Faiss index -> asset_id
    private reverseMap: Map<number, number> = new Map(); // asset_id -> Faiss index
    private dimension: number = 0;
    private indexPath: string;

    constructor() {
        const userDataPath = app.getPath('userData');
        this.indexPath = path.join(userDataPath, 'faiss-index.bin');
    }

    /**
     * 初始化向量索引
     */
    initialize(dimension: number = 1024): void {
        this.dimension = dimension;

        // 尝试加载已存在的索引
        if (fs.existsSync(this.indexPath)) {
            try {
                this.index = IndexFlatL2.read(this.indexPath);
                this.loadMaps();
                console.log('Loaded existing Faiss index from:', this.indexPath);
            } catch (error) {
                console.error('Failed to load Faiss index, creating new one:', error);
                this.index = new IndexFlatL2(dimension);
            }
        } else {
            this.index = new IndexFlatL2(dimension);
            console.log('Created new Faiss index with dimension:', dimension);
        }
    }

    /**
     * 添加向量到索引
     */
    addVector(assetId: number, embedding: number[]): void {
        if (!this.index) throw new Error('Vector index not initialized');

        // 验证向量维度
        if (embedding.length !== this.dimension) {
            throw new Error(`Invalid embedding dimension: expected ${this.dimension}, got ${embedding.length}`);
        }

        // 验证向量数据
        if (!Array.isArray(embedding) || embedding.some(v => typeof v !== 'number' || !isFinite(v))) {
            throw new Error('Invalid embedding data: must be an array of finite numbers');
        }

        const faissIndex = this.index.ntotal();
        this.index.add(embedding);

        this.assetIdMap.set(faissIndex, assetId);
        this.reverseMap.set(assetId, faissIndex);
    }

    /**
     * 删除向量
     */
    removeVector(assetId: number): void {
        const faissIndex = this.reverseMap.get(assetId);
        if (faissIndex !== undefined) {
            // Faiss IndexFlatL2 不支持直接删除
            // 我们只是从映射中删除
            this.reverseMap.delete(assetId);
            this.assetIdMap.delete(faissIndex);
        }
    }

    /**
     * 搜索相似向量
     */
    search(embedding: number[], k: number = 20): Array<{ assetId: number; distance: number }> {
        if (!this.index) throw new Error('Vector index not initialized');

        // 确保 k 不超过索引中的向量总数
        const ntotal = this.index.ntotal();
        if (ntotal === 0) {
            return [];
        }
        const actualK = Math.min(k, ntotal);

        const result = this.index.search(embedding, actualK);

        return result.labels
            .map((faissIndex: number, i: number) => {
                const assetId = this.assetIdMap.get(faissIndex);
                if (assetId === undefined) return null;

                return {
                    assetId,
                    distance: result.distances[i]
                };
            })
            .filter((item: { assetId: number; distance: number } | null): item is { assetId: number; distance: number } => item !== null);
    }

    /**
     * 保存索引到磁盘
     */
    save(): void {
        if (!this.index) throw new Error('Vector index not initialized');

        this.index.write(this.indexPath);

        // 保存映射关系
        const mapPath = this.indexPath + '.map.json';
        fs.writeFileSync(mapPath, JSON.stringify({
            assetIdMap: Array.from(this.assetIdMap.entries()),
            reverseMap: Array.from(this.reverseMap.entries())
        }));

        console.log('Saved Faiss index to:', this.indexPath);
    }

    /**
     * 加载映射关系
     */
    loadMaps(): void {
        const mapPath = this.indexPath + '.map.json';
        if (fs.existsSync(mapPath)) {
            try {
                const data = JSON.parse(fs.readFileSync(mapPath, 'utf-8'));
                this.assetIdMap = new Map(data.assetIdMap);
                this.reverseMap = new Map(data.reverseMap);
                console.log('Loaded index maps from:', mapPath);
            } catch (error) {
                console.error('Failed to load index maps:', error);
            }
        }
    }

    /**
     * 重建索引（从数据库）
     */
    rebuild(embeddings: Array<{ assetId: number; embedding: number[] }>): void {
        if (!this.index) throw new Error('Vector index not initialized');

        // 创建新索引
        this.index = new IndexFlatL2(this.dimension);
        this.assetIdMap.clear();
        this.reverseMap.clear();

        // 添加所有向量
        let successCount = 0;
        let errorCount = 0;

        embeddings.forEach(({ assetId, embedding }) => {
            try {
                this.addVector(assetId, embedding);
                successCount++;
            } catch (error) {
                console.error(`Failed to add vector for asset ${assetId}:`, error);
                console.error(`Embedding length: ${embedding?.length}, first few values:`, embedding?.slice(0, 5));
                errorCount++;
            }
        });

        this.save();
        console.log(`Rebuilt Faiss index: ${successCount} successful, ${errorCount} failed`);
    }
}
