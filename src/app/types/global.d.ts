import type { AssetAPI, FileAPI, CollectionAPI, TagAPI, ArticleAPI, SettingsAPI, ShellAPI, WindowAPI } from '../../preload/preload';

declare global {
    interface Window {
        electronAPI: {
            asset: AssetAPI;
            file: FileAPI;
            collection: CollectionAPI;
            tag: TagAPI;
            article: ArticleAPI;
            settings: SettingsAPI;
            shell: ShellAPI;
            window: WindowAPI;
        };
    }
}

export { };
