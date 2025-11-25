import { ipcMain } from 'electron';
import { dbManager } from '../database';

/**
 * 标签服务
 * 负责标签的增删改查
 */
export class TagService {
    /**
     * 注册 IPC 处理程序
     */
    registerHandlers(): void {
        ipcMain.handle('tag:getAll', async () => {
            try {
                const data = this.getAllTags();
                return { success: true, data };
            } catch (error) {
                console.error('Error getting tags:', error);
                return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
            }
        });

        ipcMain.handle('tag:create', async (_, name: string, color?: string, description?: string) => {
            try {
                const data = this.createTag(name, color, description);
                return { success: true, data };
            } catch (error) {
                console.error('Error creating tag:', error);
                return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
            }
        });

        ipcMain.handle('tag:update', async (_, id: number, data: { name?: string; color?: string; description?: string }) => {
            try {
                const result = this.updateTag(id, data);
                return { success: true, data: result };
            } catch (error) {
                console.error('Error updating tag:', error);
                return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
            }
        });

        ipcMain.handle('tag:delete', async (_, id: number) => {
            try {
                const result = this.deleteTag(id);
                return { success: true, data: result };
            } catch (error) {
                console.error('Error deleting tag:', error);
                return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
            }
        });

        ipcMain.handle('tag:getAssetTags', async (_, assetId: number) => {
            try {
                const data = this.getAssetTags(assetId);
                return { success: true, data };
            } catch (error) {
                console.error('Error getting asset tags:', error);
                return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
            }
        });

        ipcMain.handle('tag:addToAsset', async (_, assetId: number, tagId: number) => {
            try {
                const result = this.addTagToAsset(assetId, tagId);
                return { success: true, data: result };
            } catch (error) {
                console.error('Error adding tag to asset:', error);
                return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
            }
        });

        ipcMain.handle('tag:removeFromAsset', async (_, assetId: number, tagId: number) => {
            try {
                const result = this.removeTagFromAsset(assetId, tagId);
                return { success: true, data: result };
            } catch (error) {
                console.error('Error removing tag from asset:', error);
                return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
            }
        });
    }

    /**
     * 获取所有标签
     */
    getAllTags() {
        const db = dbManager.getDb();
        const stmt = db.prepare(`
            SELECT 
                t.*,
                COUNT(DISTINCT at.asset_id) as asset_count
            FROM tags t
            LEFT JOIN asset_tags at ON t.id = at.tag_id
            GROUP BY t.id
            ORDER BY t.usage_count DESC, t.name ASC
        `);
        return stmt.all();
    }

    /**
     * 根据 ID 获取标签
     */
    getTagById(id: number | bigint) {
        const db = dbManager.getDb();
        const stmt = db.prepare('SELECT * FROM tags WHERE id = ?');
        return stmt.get(id);
    }

    /**
     * 创建标签
     */
    createTag(name: string, color?: string, description?: string) {
        const db = dbManager.getDb();
        const now = Math.floor(Date.now() / 1000);

        const stmt = db.prepare(`
            INSERT INTO tags (name, color, description, category, usage_count, created_at, updated_at)
            VALUES (?, ?, ?, ?, 0, ?, ?)
        `);

        const result = stmt.run(name, color || null, description || null, null, now, now);
        return this.getTagById(result.lastInsertRowid);
    }

    /**
     * 更新标签
     */
    updateTag(id: number, data: { name?: string; color?: string; description?: string }) {
        const db = dbManager.getDb();
        const now = Math.floor(Date.now() / 1000);

        const updates: string[] = [];
        const values: any[] = [];

        if (data.name !== undefined) {
            updates.push('name = ?');
            values.push(data.name);
        }
        if (data.color !== undefined) {
            updates.push('color = ?');
            values.push(data.color);
        }
        if (data.description !== undefined) {
            updates.push('description = ?');
            values.push(data.description);
        }

        if (updates.length === 0) {
            return { changes: 0 };
        }

        updates.push('updated_at = ?');
        values.push(now, id);

        const stmt = db.prepare(`
            UPDATE tags
            SET ${updates.join(', ')}
            WHERE id = ?
        `);

        const result = stmt.run(...values);
        return { changes: result.changes };
    }

    /**
     * 删除标签
     */
    deleteTag(id: number) {
        const db = dbManager.getDb();
        const stmt = db.prepare('DELETE FROM tags WHERE id = ?');
        const result = stmt.run(id);
        return { changes: result.changes };
    }

    /**
     * 获取资源的所有标签
     */
    getAssetTags(assetId: number) {
        const db = dbManager.getDb();
        const stmt = db.prepare(`
            SELECT t.*
            FROM tags t
            INNER JOIN asset_tags at ON t.id = at.tag_id
            WHERE at.asset_id = ?
            ORDER BY t.name ASC
        `);
        return stmt.all(assetId);
    }

    /**
     * 为资源添加标签
     */
    addTagToAsset(assetId: number, tagId: number) {
        const db = dbManager.getDb();
        const now = Math.floor(Date.now() / 1000);

        const transaction = db.transaction(() => {
            // 添加关联
            const insertStmt = db.prepare(`
                INSERT OR IGNORE INTO asset_tags (asset_id, tag_id, created_at)
                VALUES (?, ?, ?)
            `);
            insertStmt.run(assetId, tagId, now);

            // 更新使用次数
            const updateStmt = db.prepare(`
                UPDATE tags
                SET usage_count = usage_count + 1,
                    updated_at = ?
                WHERE id = ?
            `);
            updateStmt.run(now, tagId);
        });

        transaction();
        return { success: true };
    }

    /**
     * 从资源移除标签
     */
    removeTagFromAsset(assetId: number, tagId: number) {
        const db = dbManager.getDb();
        const now = Math.floor(Date.now() / 1000);

        const transaction = db.transaction(() => {
            // 删除关联
            const deleteStmt = db.prepare(`
                DELETE FROM asset_tags
                WHERE asset_id = ? AND tag_id = ?
            `);
            const result = deleteStmt.run(assetId, tagId);

            // 如果删除成功，更新使用次数
            if (result.changes > 0) {
                const updateStmt = db.prepare(`
                    UPDATE tags
                    SET usage_count = MAX(0, usage_count - 1),
                        updated_at = ?
                    WHERE id = ?
                `);
                updateStmt.run(now, tagId);
            }
        });

        transaction();
        return { success: true };
    }
}

export const tagService = new TagService();
