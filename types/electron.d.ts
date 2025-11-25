import type { AssetAPI, FileAPI, CollectionAPI, TagAPI, SettingsAPI, ShellAPI } from '../src/preload/preload';

declare global {
    interface Window {
        electronAPI: {
            asset: AssetAPI;
            file: FileAPI;
            collection: CollectionAPI;
            tag: TagAPI;
            settings: SettingsAPI;
            shell: ShellAPI;
        };
    }
}

export { };
