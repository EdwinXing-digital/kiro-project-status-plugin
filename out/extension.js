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
exports.deactivate = exports.activate = void 0;
const vscode = __importStar(require("vscode"));
const ProjectStatusProvider_1 = require("./providers/ProjectStatusProvider");
const ProjectAnalyzer_1 = require("./services/ProjectAnalyzer");
const CacheManager_1 = require("./services/CacheManager");
const FileWatcher_1 = require("./services/FileWatcher");
const DashboardPanel_1 = require("./panels/DashboardPanel");
let projectAnalyzer;
let cacheManager;
let fileWatcher;
let statusProvider;
function activate(context) {
    console.log('Project Status Tracker extension is now active!');
    // Initialize services
    cacheManager = new CacheManager_1.CacheManager(context.globalStorageUri);
    projectAnalyzer = new ProjectAnalyzer_1.ProjectAnalyzer(cacheManager);
    fileWatcher = new FileWatcher_1.FileWatcher(projectAnalyzer);
    statusProvider = new ProjectStatusProvider_1.ProjectStatusProvider(projectAnalyzer);
    // Register tree data provider
    vscode.window.createTreeView('projectStatusView', {
        treeDataProvider: statusProvider,
        showCollapseAll: true
    });
    // Register commands
    const showDashboardCommand = vscode.commands.registerCommand('projectStatusTracker.showDashboard', () => {
        DashboardPanel_1.DashboardPanel.createOrShow(context.extensionUri, projectAnalyzer);
    });
    const refreshStatusCommand = vscode.commands.registerCommand('projectStatusTracker.refreshStatus', async () => {
        await projectAnalyzer.analyzeProject();
        statusProvider.refresh();
        vscode.window.showInformationMessage('Project status refreshed!');
    });
    // Start file watching
    fileWatcher.startWatching();
    // Initial analysis
    projectAnalyzer.analyzeProject().then(() => {
        statusProvider.refresh();
    });
    context.subscriptions.push(showDashboardCommand, refreshStatusCommand, fileWatcher);
}
exports.activate = activate;
function deactivate() {
    if (fileWatcher) {
        fileWatcher.dispose();
    }
}
exports.deactivate = deactivate;
//# sourceMappingURL=extension.js.map