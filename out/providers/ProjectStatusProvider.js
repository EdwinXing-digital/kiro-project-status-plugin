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
exports.ProjectStatusProvider = void 0;
const vscode = __importStar(require("vscode"));
const types_1 = require("../types");
class ProjectStatusProvider {
    constructor(projectAnalyzer) {
        this.projectAnalyzer = projectAnalyzer;
        this._onDidChangeTreeData = new vscode.EventEmitter();
        this.onDidChangeTreeData = this._onDidChangeTreeData.event;
        this.projectStatus = null;
        // Listen for project status changes
        this.projectAnalyzer.onStatusChanged((status) => {
            this.projectStatus = status;
            this.refresh();
        });
        // Load cached status on initialization
        this.loadCachedStatus();
    }
    async loadCachedStatus() {
        try {
            const cachedStatus = await this.projectAnalyzer.getCachedProjectStatus();
            if (cachedStatus) {
                this.projectStatus = cachedStatus;
                this.refresh();
            }
        }
        catch (error) {
            console.error('Failed to load cached project status:', error);
        }
    }
    refresh() {
        this._onDidChangeTreeData.fire();
    }
    getTreeItem(element) {
        return element;
    }
    getChildren(element) {
        if (!this.projectStatus) {
            return Promise.resolve([new StatusItem('No project data available', 'Click refresh to analyze project', vscode.TreeItemCollapsibleState.None, 'info')]);
        }
        if (!element) {
            // Root level - show overview
            return Promise.resolve(this.getOverviewItems());
        }
        if (element.contextValue === 'modules') {
            return Promise.resolve(this.getModuleItems());
        }
        if (element.contextValue === 'module') {
            return Promise.resolve(this.getModuleDetails(element.label));
        }
        if (element.contextValue === 'tasks') {
            const moduleName = element.tooltip;
            return Promise.resolve(this.getTaskItems(moduleName));
        }
        return Promise.resolve([]);
    }
    getOverviewItems() {
        if (!this.projectStatus)
            return [];
        const items = [];
        // Project summary
        items.push(new StatusItem(`Total Requirements: ${this.projectStatus.totalRequirements}`, 'Total number of main requirements across all modules', vscode.TreeItemCollapsibleState.None, 'requirement'));
        items.push(new StatusItem(`Total Acceptance Criteria: ${this.projectStatus.totalAcceptanceCriteria}`, 'Total number of acceptance criteria across all modules', vscode.TreeItemCollapsibleState.None, 'requirement'));
        items.push(new StatusItem(`Total Tasks: ${this.projectStatus.totalTasks}`, 'Total number of tasks across all modules', vscode.TreeItemCollapsibleState.None, 'task'));
        items.push(new StatusItem(`Completion: ${this.projectStatus.completionPercentage}%`, `${this.projectStatus.completedTasks} of ${this.projectStatus.totalTasks} tasks completed`, vscode.TreeItemCollapsibleState.None, 'progress'));
        // Task status breakdown
        items.push(new StatusItem(`✅ Completed: ${this.projectStatus.completedTasks}`, 'Completed tasks', vscode.TreeItemCollapsibleState.None, 'completed'));
        items.push(new StatusItem(`🔄 In Progress: ${this.projectStatus.inProgressTasks}`, 'Tasks currently in progress', vscode.TreeItemCollapsibleState.None, 'inprogress'));
        items.push(new StatusItem(`⏳ Pending: ${this.projectStatus.pendingTasks}`, 'Pending tasks', vscode.TreeItemCollapsibleState.None, 'pending'));
        // Modules section
        items.push(new StatusItem('Modules', `${this.projectStatus.modules.length} modules found`, vscode.TreeItemCollapsibleState.Expanded, 'modules'));
        return items;
    }
    getModuleItems() {
        if (!this.projectStatus)
            return [];
        return this.projectStatus.modules.map(module => {
            const taskCounts = this.calculateModuleTaskCounts(module);
            const completionPercentage = taskCounts.total > 0
                ? Math.round((taskCounts.completed / taskCounts.total) * 100)
                : 0;
            return new StatusItem(module.name, `${completionPercentage}% complete (${taskCounts.completed}/${taskCounts.total} tasks)`, vscode.TreeItemCollapsibleState.Collapsed, 'module');
        });
    }
    getModuleDetails(moduleName) {
        if (!this.projectStatus)
            return [];
        const module = this.projectStatus.modules.find(m => m.name === moduleName);
        if (!module)
            return [];
        const items = [];
        const taskCounts = this.calculateModuleTaskCounts(module);
        items.push(new StatusItem(`Requirements: ${module.requirements.length}`, 'Number of requirements in this module', vscode.TreeItemCollapsibleState.None, 'requirement'));
        items.push(new StatusItem(`Tasks: ${taskCounts.total}`, `${taskCounts.completed} completed, ${taskCounts.inProgress} in progress, ${taskCounts.pending} pending`, vscode.TreeItemCollapsibleState.Collapsed, 'tasks', moduleName));
        return items;
    }
    getTaskItems(moduleName) {
        if (!this.projectStatus)
            return [];
        const module = this.projectStatus.modules.find(m => m.name === moduleName);
        if (!module)
            return [];
        return module.tasks.map(task => this.createTaskItem(task));
    }
    createTaskItem(task) {
        const statusIcon = this.getTaskStatusIcon(task.status);
        const label = `${statusIcon} ${task.title}`;
        const tooltip = `Requirements: ${task.requirements.join(', ') || 'None'}`;
        const collapsibleState = task.subtasks && task.subtasks.length > 0
            ? vscode.TreeItemCollapsibleState.Collapsed
            : vscode.TreeItemCollapsibleState.None;
        const item = new StatusItem(label, tooltip, collapsibleState, 'task');
        // Add command to open file at specific line
        item.command = {
            command: 'vscode.open',
            title: 'Open Task',
            arguments: [
                vscode.Uri.file(task.filePath),
                { selection: new vscode.Range(task.lineNumber - 1, 0, task.lineNumber - 1, 0) }
            ]
        };
        return item;
    }
    getTaskStatusIcon(status) {
        switch (status) {
            case types_1.TaskStatus.COMPLETED:
                return '✅';
            case types_1.TaskStatus.IN_PROGRESS:
                return '🔄';
            case types_1.TaskStatus.PENDING:
                return '⏳';
            default:
                return '❓';
        }
    }
    calculateModuleTaskCounts(module) {
        let total = 0;
        let completed = 0;
        let inProgress = 0;
        let pending = 0;
        const countTasks = (tasks) => {
            for (const task of tasks) {
                total++;
                switch (task.status) {
                    case types_1.TaskStatus.COMPLETED:
                        completed++;
                        break;
                    case types_1.TaskStatus.IN_PROGRESS:
                        inProgress++;
                        break;
                    case types_1.TaskStatus.PENDING:
                        pending++;
                        break;
                }
                if (task.subtasks) {
                    countTasks(task.subtasks);
                }
            }
        };
        countTasks(module.tasks);
        return { total, completed, inProgress, pending };
    }
}
exports.ProjectStatusProvider = ProjectStatusProvider;
class StatusItem extends vscode.TreeItem {
    constructor(label, tooltip, collapsibleState, contextValue, moduleContext) {
        super(label, collapsibleState);
        this.label = label;
        this.tooltip = tooltip;
        this.collapsibleState = collapsibleState;
        this.contextValue = contextValue;
        this.moduleContext = moduleContext;
        this.tooltip = tooltip;
        this.contextValue = contextValue;
    }
}
//# sourceMappingURL=ProjectStatusProvider.js.map