import { dbManager } from '../database';
import { randomUUID } from 'node:crypto';

export interface CreateCollectionDto {
    name: string;
    description?: string;
    parentId?: number;
}

export interface UpdateCollectionDto {
    id: number;
    name?: string;
    description?: string;
    parentId?: number;
    coverAssetId?: number;
    sortOrder?: number;
}

class CollectionService {
    /**
     * 创建集合
     */
    createCollection(data: CreateCollectionDto) {
        const db = dbManager.getDb();
        if (!db) throw new Error('Database not initialized');

        const now = Math.floor(Date.now() / 1000);
        const uuid = randomUUID();

        const stmt = db.prepare(`
            INSERT INTO collections (
                uuid, name, description, parent_id, 
                created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?)
        `);

        const result = stmt.run(
            uuid,
            data.name,
            data.description || null,
            data.parentId || null,
            now,
            now
        );

        return {
            id: result.lastInsertRowid as number,
            uuid,
            ...data,
            createdAt: now,
            updatedAt: now
        };
    }

    /**
     * 获取所有集合
     */
    getCollections() {
        const db = dbManager.getDb();
        if (!db) throw new Error('Database not initialized');

        const stmt = db.prepare(`
            SELECT 
                c.*,
                (SELECT COUNT(*) FROM collection_assets ca WHERE ca.collection_id = c.id) as asset_count
            FROM collections c
            ORDER BY c.sort_order ASC, c.created_at DESC
        `);

        return stmt.all();
    }

    /**
     * 获取集合详情
     */
    getCollectionById(id: number) {
        const db = dbManager.getDb();
        if (!db) throw new Error('Database not initialized');

        const stmt = db.prepare('SELECT * FROM collections WHERE id = ?');
        return stmt.get(id);
    }

    /**
     * 更新集合
     */
    updateCollection(data: UpdateCollectionDto) {
        const db = dbManager.getDb();
        if (!db) throw new Error('Database not initialized');

        const updates: string[] = [];
        const params: any[] = [];

        if (data.name !== undefined) {
            updates.push('name = ?');
            params.push(data.name);
        }
        if (data.description !== undefined) {
            updates.push('description = ?');
            params.push(data.description);
        }
        if (data.parentId !== undefined) {
            updates.push('parent_id = ?');
            params.push(data.parentId);
        }
        if (data.coverAssetId !== undefined) {
            updates.push('cover_asset_id = ?');
            params.push(data.coverAssetId);
        }
        if (data.sortOrder !== undefined) {
            updates.push('sort_order = ?');
            params.push(data.sortOrder);
        }

        if (updates.length === 0) return;

        const now = Math.floor(Date.now() / 1000);
        updates.push('updated_at = ?');
        params.push(now);

        params.push(data.id);

        const stmt = db.prepare(`
            UPDATE collections 
            SET ${updates.join(', ')}
            WHERE id = ?
        `);

        return stmt.run(...params);
    }

    /**
     * 删除集合
     */
    deleteCollection(id: number) {
        const db = dbManager.getDb();
        if (!db) throw new Error('Database not initialized');

        const stmt = db.prepare('DELETE FROM collections WHERE id = ?');
        return stmt.run(id);
    }

    /**
     * 添加资源到集合
     */
    addAssetsToCollection(collectionId: number, assetIds: number[]) {
        const db = dbManager.getDb();
        if (!db) throw new Error('Database not initialized');

        const now = Math.floor(Date.now() / 1000);

        const insert = db.prepare(`
            INSERT OR IGNORE INTO collection_assets (
                collection_id, asset_id, added_at
            ) VALUES (?, ?, ?)
        `);

        const transaction = db.transaction(() => {
            for (const assetId of assetIds) {
                insert.run(collectionId, assetId, now);
            }
        });

        transaction();
    }

    /**
     * 从集合移除资源
     */
    removeAssetsFromCollection(collectionId: number, assetIds: number[]) {
        const db = dbManager.getDb();
        if (!db) throw new Error('Database not initialized');

        const stmt = db.prepare(`
            DELETE FROM collection_assets 
            WHERE collection_id = ? AND asset_id = ?
        `);

        const transaction = db.transaction(() => {
            for (const assetId of assetIds) {
                stmt.run(collectionId, assetId);
            }
        });

        transaction();
    }

    /**
     * 获取集合中的资源
     */
    getCollectionAssets(collectionId: number, options?: { limit?: number; offset?: number }) {
        const db = dbManager.getDb();
        if (!db) throw new Error('Database not initialized');

        const { limit = 50, offset = 0 } = options || {};

        const stmt = db.prepare(`
            SELECT 
                a.*,
                ca.added_at as collection_added_at,
                i.width,
                i.height
            FROM collection_assets ca
            JOIN assets a ON ca.asset_id = a.id
            LEFT JOIN asset_images i ON a.id = i.asset_id
            WHERE ca.collection_id = ? AND a.is_deleted = 0
            ORDER BY ca.sort_order ASC, ca.added_at DESC
            LIMIT ? OFFSET ?
        `);

        return stmt.all(collectionId, limit, offset);
    }
}

export const collectionService = new CollectionService();
