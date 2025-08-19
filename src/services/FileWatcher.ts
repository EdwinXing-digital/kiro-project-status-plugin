import * as vscode from 'vscode';
import * as path from 'path';
import { ProjectAnalyzer } from './ProjectAnalyzer';

export class FileWatcher implements vscode.Disposable {
    private watchers: vscode.FileSystemWatcher[] = [];
    private debounceTimer: NodeJS.Timeout | null = null;
    private readonly debounceDelay = 1000; // 1 second

    constructor(private projectAnalyzer: ProjectAnalyzer) {}

    startWatching(): void {
        this.stopWatching();

        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (!workspaceFolders || workspaceFolders.length === 0) {
            return;
        }

        const workspaceRoot = workspaceFolders[0].uri.fsPath;
        const specsPath = path.join(workspaceRoot, '.kiro', 'specs');

        // Watch for requirements.md files
        const requirementsPattern = new vscode.RelativePattern(
            specsPath,
            '**/requirements.md'
        );
        const requirementsWatcher = vscode.workspace.createFileSystemWatcher(requirementsPattern);
        
        // Watch for tasks.md files
        const tasksPattern = new vscode.RelativePattern(
            specsPath,
            '**/tasks.md'
        );
        const tasksWatcher = vscode.workspace.createFileSystemWatcher(tasksPattern);

        // Set up event handlers
        this.setupWatcherEvents(requirementsWatcher);
        this.setupWatcherEvents(tasksWatcher);

        this.watchers.push(requirementsWatcher, tasksWatcher);

        console.log('File watchers started for project status tracking');
    }

    private setupWatcherEvents(watcher: vscode.FileSystemWatcher): void {
        watcher.onDidChange(this.onFileChanged.bind(this));
        watcher.onDidCreate(this.onFileChanged.bind(this));
        watcher.onDidDelete(this.onFileChanged.bind(this));
    }

    private onFileChanged(uri: vscode.Uri): void {
        console.log(`File changed: ${uri.fsPath}`);
        
        // Debounce the analysis to avoid multiple rapid updates
        if (this.debounceTimer) {
            clearTimeout(this.debounceTimer);
        }

        this.debounceTimer = setTimeout(async () => {
            try {
                await this.projectAnalyzer.analyzeProject();
                console.log('Project status updated due to file change');
            } catch (error) {
                console.error('Failed to update project status after file change:', error);
                vscode.window.showErrorMessage(
                    `Failed to update project status: ${error instanceof Error ? error.message : 'Unknown error'}`
                );
            }
        }, this.debounceDelay);
    }

    stopWatching(): void {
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

    dispose(): void {
        this.stopWatching();
    }

    // Method to manually trigger analysis (useful for testing or manual refresh)
    async triggerAnalysis(): Promise<void> {
        if (this.debounceTimer) {
            clearTimeout(this.debounceTimer);
            this.debounceTimer = null;
        }

        try {
            await this.projectAnalyzer.analyzeProject();
            vscode.window.showInformationMessage('Project status updated successfully');
        } catch (error) {
            console.error('Failed to trigger project analysis:', error);
            vscode.window.showErrorMessage(
                `Failed to update project status: ${error instanceof Error ? error.message : 'Unknown error'}`
            );
        }
    }

    // Get current watching status
    isWatching(): boolean {
        return this.watchers.length > 0;
    }

    // Get list of watched patterns
    getWatchedPatterns(): string[] {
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