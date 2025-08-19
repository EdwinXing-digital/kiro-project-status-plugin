"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CacheManager = void 0;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const crypto = __importStar(require("crypto"));
class CacheManager {
    constructor(storageUri) {
        this.storageUri = storageUri;
        this.cacheFilePath = path.join(storageUri.fsPath, 'project-status-cache.json');
        this.ensureStorageDirectory();
    }
    ensureStorageDirectory() {
        const storageDir = path.dirname(this.cacheFilePath);
        if (!fs.existsSync(storageDir)) {
            fs.mkdirSync(storageDir, { recursive: true });
        }
    }
    async saveProjectStatus(projectStatus) {
        try {
            const fileHashes = await this.calculateFileHashes(projectStatus);
            const cacheData = {
                projectStatus,
                lastAnalyzed: new Date(),
                fileHashes
            };
            const jsonData = JSON.stringify(cacheData, null, 2);
            fs.writeFileSync(this.cacheFilePath, jsonData, 'utf-8');
        }
        catch (error) {
            console.error('Failed to save project status cache:', error);
        }
    }
    async getProjectStatus() {
        try {
            if (!fs.existsSync(this.cacheFilePath)) {
                return null;
            }
            const jsonData = fs.readFileSync(this.cacheFilePath, 'utf-8');
            const cacheData = JSON.parse(jsonData);
            // Check if cache is still valid by comparing file hashes
            const currentHashes = await this.calculateFileHashes(cacheData.projectStatus);
            const isValid = this.areHashesEqual(cacheData.fileHashes, currentHashes);
            if (isValid) {
                return cacheData.projectStatus;
            }
            else {
                // Cache is invalid, remove it
                this.clearCache();
                return null;
            }
        }
        catch (error) {
            console.error('Failed to read project status cache:', error);
            return null;
        }
    }
    async isCacheValid() {
        try {
            if (!fs.existsSync(this.cacheFilePath)) {
                return false;
            }
            const jsonData = fs.readFileSync(this.cacheFilePath, 'utf-8');
            const cacheData = JSON.parse(jsonData);
            const currentHashes = await this.calculateFileHashes(cacheData.projectStatus);
            return this.areHashesEqual(cacheData.fileHashes, currentHashes);
        }
        catch (error) {
            console.error('Failed to validate cache:', error);
            return false;
        }
    }
    clearCache() {
        try {
            if (fs.existsSync(this.cacheFilePath)) {
                fs.unlinkSync(this.cacheFilePath);
            }
        }
        catch (error) {
            console.error('Failed to clear cache:', error);
        }
    }
    async calculateFileHashes(projectStatus) {
        const hashes = {};
        for (const module of projectStatus.modules) {
            if (module.requirementsFile && fs.existsSync(module.requirementsFile)) {
                hashes[module.requirementsFile] = await this.calculateFileHash(module.requirementsFile);
            }
            if (module.tasksFile && fs.existsSync(module.tasksFile)) {
                hashes[module.tasksFile] = await this.calculateFileHash(module.tasksFile);
            }
        }
        return hashes;
    }
    async calculateFileHash(filePath) {
        try {
            const content = fs.readFileSync(filePath, 'utf-8');
            return crypto.createHash('md5').update(content).digest('hex');
        }
        catch (error) {
            console.error(`Failed to calculate hash for ${filePath}:`, error);
            return '';
        }
    }
    areHashesEqual(hash1, hash2) {
        const keys1 = Object.keys(hash1);
        const keys2 = Object.keys(hash2);
        if (keys1.length !== keys2.length) {
            return false;
        }
        for (const key of keys1) {
            if (hash1[key] !== hash2[key]) {
                return false;
            }
        }
        return true;
    }
    getCacheInfo() {
        try {
            if (!fs.existsSync(this.cacheFilePath)) {
                return { exists: false };
            }
            const stats = fs.statSync(this.cacheFilePath);
            return {
                exists: true,
                lastModified: stats.mtime,
                size: stats.size
            };
        }
        catch (error) {
            console.error('Failed to get cache info:', error);
            return { exists: false };
        }
    }
}
exports.CacheManager = CacheManager;
//# sourceMappingURL=CacheManager.js.map