import * as vscode from 'vscode';
import { ProjectStatusProvider } from './providers/ProjectStatusProvider';
import { ProjectAnalyzer } from './services/ProjectAnalyzer';
import { CacheManager } from './services/CacheManager';
import { FileWatcher } from './services/FileWatcher';
import { DashboardPanel } from './panels/DashboardPanel';

let projectAnalyzer: ProjectAnalyzer;
let cacheManager: CacheManager;
let fileWatcher: FileWatcher;
let statusProvider: ProjectStatusProvider;

export function activate(context: vscode.ExtensionContext) {
    console.log('Project Status Tracker extension is now active!');

    // Initialize services
    cacheManager = new CacheManager(context.globalStorageUri);
    projectAnalyzer = new ProjectAnalyzer(cacheManager);
    fileWatcher = new FileWatcher(projectAnalyzer);
    statusProvider = new ProjectStatusProvider(projectAnalyzer);

    // Register tree data provider
    vscode.window.createTreeView('projectStatusView', {
        treeDataProvider: statusProvider,
        showCollapseAll: true
    });

    // Register commands
    const showDashboardCommand = vscode.commands.registerCommand(
        'projectStatusTracker.showDashboard',
        () => {
            DashboardPanel.createOrShow(context.extensionUri, projectAnalyzer);
        }
    );

    const refreshStatusCommand = vscode.commands.registerCommand(
        'projectStatusTracker.refreshStatus',
        async () => {
            await projectAnalyzer.analyzeProject();
            statusProvider.refresh();
            vscode.window.showInformationMessage('Project status refreshed!');
        }
    );

    // Start file watching
    fileWatcher.startWatching();

    // Initial analysis
    projectAnalyzer.analyzeProject().then(() => {
        statusProvider.refresh();
    });

    context.subscriptions.push(
        showDashboardCommand,
        refreshStatusCommand,
        fileWatcher
    );
}

export function deactivate() {
    if (fileWatcher) {
        fileWatcher.dispose();
    }
}