import { contextBridge, ipcRenderer, webUtils } from 'electron';

/**
 * 资源 API 接口
 */
export interface AssetAPI {
    getImages: (options?: {
        limit?: number;
        offset?: number;
        orderBy?: 'created_at' | 'updated_at' | 'rating' | 'title';
        order?: 'ASC' | 'DESC';
        isFavorite?: boolean;
    }) => Promise<any>;
    getAll: (options?: {
        limit?: number;
        offset?: number;
        orderBy?: 'created_at' | 'updated_at' | 'rating' | 'title';
        order?: 'ASC' | 'DESC';
        isFavorite?: boolean;
        assetType?: string;
    }) => Promise<any>;
    getById: (id: number) => Promise<any>;
    search: (query: string, assetType?: string) => Promise<any>;
    toggleFavorite: (id: number) => Promise<any>;
    updateRating: (id: number, rating: number) => Promise<any>;
    getStats: () => Promise<any>;
    countAll: () => Promise<any>;
    countUncategorized: () => Promise<any>;
    countUntagged: () => Promise<any>;
    countDeleted: () => Promise<any>;
    deleteImage: (id: string) => Promise<any>;
    getDeleted: (options?: {
        limit?: number;
        offset?: number;
        orderBy?: 'created_at' | 'updated_at' | 'rating' | 'title';
        order?: 'ASC' | 'DESC';
    }) => Promise<any>;
    permanentlyDeleteImage: (id: string) => Promise<any>;
    downloadFromUrl: (url: string) => Promise<any>;
}

/**
 * 文件 API 接口
 */
export interface FileAPI {
    select: () => Promise<any>;
    import: (filePaths: string[]) => Promise<any>;
    getPath: (file: File) => string;
}

/**
 * 集合 API 接口
 */
export interface CollectionAPI {
    create: (data: { name: string; description?: string; parentId?: number }) => Promise<any>;
    getAll: () => Promise<any>;
    getById: (id: number) => Promise<any>;
    update: (data: { id: number; name?: string; description?: string; parentId?: number; coverAssetId?: number; sortOrder?: number }) => Promise<any>;
    delete: (id: number) => Promise<any>;
    addAssets: (collectionId: number, assetIds: number[]) => Promise<any>;
    removeAssets: (collectionId: number, assetIds: number[]) => Promise<any>;
    getAssets: (collectionId: number, options?: { limit?: number; offset?: number }) => Promise<any>;
}

/**
 * 标签 API 接口
 */
export interface TagAPI {
    getAll: () => Promise<any>;
    create: (name: string, color?: string, description?: string) => Promise<any>;
    update: (id: number, data: { name?: string; color?: string; description?: string }) => Promise<any>;
    delete: (id: number) => Promise<any>;
    getAssetTags: (assetId: number) => Promise<any>;
    addToAsset: (assetId: number, tagId: number) => Promise<any>;
    removeFromAsset: (assetId: number, tagId: number) => Promise<any>;
}

/**
 * 文章 API 接口
 */
export interface ArticleAPI {
    create: (articleData: { title: string; content: string; jsonContent: any }) => Promise<any>;
    getById: (id: number) => Promise<any>;
    update: (id: number, articleData: { title?: string; content?: string; jsonContent?: any }) => Promise<any>;
    delete: (id: number) => Promise<any>;
    getAll: () => Promise<any>;
}

/**
 * 设置 API 接口
 */
export interface SettingsAPI {
    getAll: () => Promise<any>;
    get: (key: string) => Promise<any>;
    set: (key: string, value: any) => Promise<any>;
    setMultiple: (values: Record<string, any>) => Promise<any>;
}

/**
 * Shell API 接口
 */
export interface ShellAPI {
    openExternal: (url: string) => Promise<void>;
}

/**
 * Window API 接口
 */
export interface WindowAPI {
    updateTheme: (theme: 'light' | 'dark') => Promise<void>;
}

// 暴露安全的 API 到渲染进程
contextBridge.exposeInMainWorld('electronAPI', {
    asset: {
        getImages: (options?: any) => ipcRenderer.invoke('asset:getImages', options),
        getAll: (options?: any) => ipcRenderer.invoke('asset:getAll', options),
        getById: (id: number) => ipcRenderer.invoke('asset:getById', id),
        search: (query: string, assetType?: string) =>
            ipcRenderer.invoke('asset:search', query, assetType),
        toggleFavorite: (id: number) => ipcRenderer.invoke('asset:toggleFavorite', id),
        updateRating: (id: number, rating: number) =>
            ipcRenderer.invoke('asset:updateRating', id, rating),
        getStats: () => ipcRenderer.invoke('asset:getStats'),
        countAll: () => ipcRenderer.invoke('asset:countAll'),
        countUncategorized: () => ipcRenderer.invoke('asset:countUncategorized'),
        countUntagged: () => ipcRenderer.invoke('asset:countUntagged'),
        countDeleted: () => ipcRenderer.invoke('asset:countDeleted'),
        deleteImage: (id: string) => ipcRenderer.invoke('asset:delete', id),
        getDeleted: (options?: any) => ipcRenderer.invoke('asset:getDeleted', options),
        permanentlyDeleteImage: (id: string) => ipcRenderer.invoke('asset:permanentlyDelete', id),
        downloadFromUrl: (url: string) => ipcRenderer.invoke('asset:downloadFromUrl', url),
    } as AssetAPI,
    file: {
        select: () => ipcRenderer.invoke('file:select'),
        import: (filePaths: string[]) => ipcRenderer.invoke('file:import', filePaths),
        getPath: (file: File) => {
            if (webUtils && webUtils.getPathForFile) {
                return webUtils.getPathForFile(file);
            }
            // @ts-ignore
            return file.path;
        }
    } as FileAPI,
    collection: {
        create: (data: any) => ipcRenderer.invoke('collection:create', data),
        getAll: () => ipcRenderer.invoke('collection:getAll'),
        getById: (id: number) => ipcRenderer.invoke('collection:getById', id),
        update: (data: any) => ipcRenderer.invoke('collection:update', data),
        delete: (id: number) => ipcRenderer.invoke('collection:delete', id),
        addAssets: (collectionId: number, assetIds: number[]) => ipcRenderer.invoke('collection:addAssets', collectionId, assetIds),
        removeAssets: (collectionId: number, assetIds: number[]) => ipcRenderer.invoke('collection:removeAssets', collectionId, assetIds),
        getAssets: (collectionId: number, options?: any) => ipcRenderer.invoke('collection:getAssets', collectionId, options),
    } as CollectionAPI,
    tag: {
        getAll: () => ipcRenderer.invoke('tag:getAll'),
        create: (name: string, color?: string, description?: string) =>
            ipcRenderer.invoke('tag:create', name, color, description),
        update: (id: number, data: any) => ipcRenderer.invoke('tag:update', id, data),
        delete: (id: number) => ipcRenderer.invoke('tag:delete', id),
        getAssetTags: (assetId: number) => ipcRenderer.invoke('tag:getAssetTags', assetId),
        addToAsset: (assetId: number, tagId: number) => ipcRenderer.invoke('tag:addToAsset', assetId, tagId),
        removeFromAsset: (assetId: number, tagId: number) => ipcRenderer.invoke('tag:removeFromAsset', assetId, tagId),
    } as TagAPI,
    article: {
        create: (articleData: any) => ipcRenderer.invoke('article:create', articleData),
        getById: (id: number) => ipcRenderer.invoke('article:getById', id),
        update: (id: number, articleData: any) => ipcRenderer.invoke('article:update', id, articleData),
        delete: (id: number) => ipcRenderer.invoke('article:delete', id),
        getAll: () => ipcRenderer.invoke('article:getAll'),
    } as ArticleAPI,
    settings: {
        getAll: () => ipcRenderer.invoke('settings:getAll'),
        get: (key: string) => ipcRenderer.invoke('settings:get', key),
        set: (key: string, value: any) => ipcRenderer.invoke('settings:set', key, value),
        setMultiple: (values: Record<string, any>) => ipcRenderer.invoke('settings:setMultiple', values),
    } as SettingsAPI,
    shell: {
        openExternal: (url: string) => ipcRenderer.invoke('shell:openExternal', url),
    } as ShellAPI,
    window: {
        updateTheme: (theme: 'light' | 'dark') => ipcRenderer.invoke('window:updateTheme', theme),
    } as WindowAPI,
});
