import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';
import { ProjectStatus, CacheData } from '../types';

export class CacheManager {
    private cacheFilePath: string;

    constructor(private storageUri: vscode.Uri) {
        this.cacheFilePath = path.join(storageUri.fsPath, 'project-status-cache.json');
        this.ensureStorageDirectory();
    }

    private ensureStorageDirectory(): void {
        const storageDir = path.dirname(this.cacheFilePath);
        if (!fs.existsSync(storageDir)) {
            fs.mkdirSync(storageDir, { recursive: true });
        }
    }

    async saveProjectStatus(projectStatus: ProjectStatus): Promise<void> {
        try {
            const fileHashes = await this.calculateFileHashes(projectStatus);
            const cacheData: CacheData = {
                projectStatus,
                lastAnalyzed: new Date(),
                fileHashes
            };

            const jsonData = JSON.stringify(cacheData, null, 2);
            fs.writeFileSync(this.cacheFilePath, jsonData, 'utf-8');
        } catch (error) {
            console.error('Failed to save project status cache:', error);
        }
    }

    async getProjectStatus(): Promise<ProjectStatus | null> {
        try {
            if (!fs.existsSync(this.cacheFilePath)) {
                return null;
            }

            const jsonData = fs.readFileSync(this.cacheFilePath, 'utf-8');
            const cacheData: CacheData = JSON.parse(jsonData);

            // Check if cache is still valid by comparing file hashes
            const currentHashes = await this.calculateFileHashes(cacheData.projectStatus);
            const isValid = this.areHashesEqual(cacheData.fileHashes, currentHashes);

            if (isValid) {
                return cacheData.projectStatus;
            } else {
                // Cache is invalid, remove it
                this.clearCache();
                return null;
            }
        } catch (error) {
            console.error('Failed to read project status cache:', error);
            return null;
        }
    }

    async isCacheValid(): Promise<boolean> {
        try {
            if (!fs.existsSync(this.cacheFilePath)) {
                return false;
            }

            const jsonData = fs.readFileSync(this.cacheFilePath, 'utf-8');
            const cacheData: CacheData = JSON.parse(jsonData);

            const currentHashes = await this.calculateFileHashes(cacheData.projectStatus);
            return this.areHashesEqual(cacheData.fileHashes, currentHashes);
        } catch (error) {
            console.error('Failed to validate cache:', error);
            return false;
        }
    }

    clearCache(): void {
        try {
            if (fs.existsSync(this.cacheFilePath)) {
                fs.unlinkSync(this.cacheFilePath);
            }
        } catch (error) {
            console.error('Failed to clear cache:', error);
        }
    }

    private async calculateFileHashes(projectStatus: ProjectStatus): Promise<{ [filePath: string]: string }> {
        const hashes: { [filePath: string]: string } = {};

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

    private async calculateFileHash(filePath: string): Promise<string> {
        try {
            const content = fs.readFileSync(filePath, 'utf-8');
            return crypto.createHash('md5').update(content).digest('hex');
        } catch (error) {
            console.error(`Failed to calculate hash for ${filePath}:`, error);
            return '';
        }
    }

    private areHashesEqual(hash1: { [key: string]: string }, hash2: { [key: string]: string }): boolean {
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

    getCacheInfo(): { exists: boolean; lastModified?: Date; size?: number } {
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
        } catch (error) {
            console.error('Failed to get cache info:', error);
            return { exists: false };
        }
    }
}