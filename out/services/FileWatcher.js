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
exports.FileWatcher = void 0;
const vscode = __importStar(require("vscode"));
const path = __importStar(require("path"));
class FileWatcher {
    constructor(projectAnalyzer) {
        this.projectAnalyzer = projectAnalyzer;
        this.watchers = [];
        this.debounceTimer = null;
        this.debounceDelay = 1000; // 1 second
    }
    startWatching() {
        this.stopWatching();
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (!workspaceFolders || workspaceFolders.length === 0) {
            return;
        }
        const workspaceRoot = workspaceFolders[0].uri.fsPath;
        const specsPath = path.join(workspaceRoot, '.kiro', 'specs');
        // Watch for requirements.md files
        const requirementsPattern = new vscode.RelativePattern(specsPath, '**/requirements.md');
        const requirementsWatcher = vscode.workspace.createFileSystemWatcher(requirementsPattern);
        // Watch for tasks.md files
        const tasksPattern = new vscode.RelativePattern(specsPath, '**/tasks.md');
        const tasksWatcher = vscode.workspace.createFileSystemWatcher(tasksPattern);
        // Set up event handlers
        this.setupWatcherEvents(requirementsWatcher);
        this.setupWatcherEvents(tasksWatcher);
        this.watchers.push(requirementsWatcher, tasksWatcher);
        console.log('File watchers started for project status tracking');
    }
    setupWatcherEvents(watcher) {
        watcher.onDidChange(this.onFileChanged.bind(this));
        watcher.onDidCreate(this.onFileChanged.bind(this));
        watcher.onDidDelete(this.onFileChanged.bind(this));
    }
    onFileChanged(uri) {
        console.log(`File changed: ${uri.fsPath}`);
        // Debounce the analysis to avoid multiple rapid updates
        if (this.debounceTimer) {
            clearTimeout(this.debounceTimer);
        }
        this.debounceTimer = setTimeout(async () => {
            try {
                await this.projectAnalyzer.analyzeProject();
                console.log('Project status updated due to file change');
            }
            catch (error) {
                console.error('Failed to update project status after file change:', error);
                vscode.window.showErrorMessage(`Failed to update project status: ${error instanceof Error ? error.message : 'Unknown error'}`);
            }
        }, this.debounceDelay);
    }
    stopWatching() {
        if (this.debounceTimer) {
            clearTimeout(this.debounceTimer);
            this.debounceTimer = null;
        }
        for (const watcher of this.watchers) {
            watcher.dispose();
        }
        this.watchers = [];
        console.log('File watchers stopped');
    }
    dispose() {
        this.stopWatching();
    }
    // Method to manually trigger analysis (useful for testing or manual refresh)
    async triggerAnalysis() {
        if (this.debounceTimer) {
            clearTimeout(this.debounceTimer);
            this.debounceTimer = null;
        }
        try {
            await this.projectAnalyzer.analyzeProject();
            vscode.window.showInformationMessage('Project status updated successfully');
        }
        catch (error) {
            console.error('Failed to trigger project analysis:', error);
            vscode.window.showErrorMessage(`Failed to update project status: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }
    // Get current watching status
    isWatching() {
        return this.watchers.length > 0;
    }
    // Get list of watched patterns
    getWatchedPatterns() {
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (!workspaceFolders || workspaceFolders.length === 0) {
            return [];
        }
        const workspaceRoot = workspaceFolders[0].uri.fsPath;
        const specsPath = path.join(workspaceRoot, '.kiro', 'specs');
        return [
            path.join(specsPath, '**/requirements.md'),
            path.join(specsPath, '**/tasks.md')
        ];
    }
}
exports.FileWatcher = FileWatcher;
//# sourceMappingURL=FileWatcher.js.map