import * as vscode from 'vscode';
import * as path from 'path';
import { ProjectAnalyzer } from '../services/ProjectAnalyzer';
import { ProjectStatus, ProjectModule, Task, TaskStatus } from '../types';

export class ProjectStatusProvider implements vscode.TreeDataProvider<StatusItem> {
    private _onDidChangeTreeData: vscode.EventEmitter<StatusItem | undefined | null | void> = new vscode.EventEmitter<StatusItem | undefined | null | void>();
    readonly onDidChangeTreeData: vscode.Event<StatusItem | undefined | null | void> = this._onDidChangeTreeData.event;

    private projectStatus: ProjectStatus | null = null;

    constructor(private projectAnalyzer: ProjectAnalyzer) {
        // Listen for project status changes
        this.projectAnalyzer.onStatusChanged((status) => {
            this.projectStatus = status;
            this.refresh();
        });

        // Load cached status on initialization
        this.loadCachedStatus();
    }

    private async loadCachedStatus(): Promise<void> {
        try {
            const cachedStatus = await this.projectAnalyzer.getCachedProjectStatus();
            if (cachedStatus) {
                this.projectStatus = cachedStatus;
                this.refresh();
            }
        } catch (error) {
            console.error('Failed to load cached project status:', error);
        }
    }

    refresh(): void {
        this._onDidChangeTreeData.fire();
    }

    getTreeItem(element: StatusItem): vscode.TreeItem {
        return element;
    }

    getChildren(element?: StatusItem): Thenable<StatusItem[]> {
        if (!this.projectStatus) {
            return Promise.resolve([new StatusItem(
                'No project data available',
                'Click refresh to analyze project',
                vscode.TreeItemCollapsibleState.None,
                'info'
            )]);
        }

        if (!element) {
            // Root level - show overview
            return Promise.resolve(this.getOverviewItems());
        }

        if (element.contextValue === 'modules') {
            return Promise.resolve(this.getModuleItems());
        }

        if (element.contextValue === 'module') {
            return Promise.resolve(this.getModuleDetails(element.label as string));
        }

        if (element.contextValue === 'tasks') {
            const moduleName = element.tooltip as string;
            return Promise.resolve(this.getTaskItems(moduleName));
        }

        return Promise.resolve([]);
    }

    private getOverviewItems(): StatusItem[] {
        if (!this.projectStatus) return [];

        const items: StatusItem[] = [];

        // Project summary
        items.push(new StatusItem(
            `Total Requirements: ${this.projectStatus.totalRequirements}`,
            'Total number of main requirements across all modules',
            vscode.TreeItemCollapsibleState.None,
            'requirement'
        ));

        items.push(new StatusItem(
            `Total Acceptance Criteria: ${this.projectStatus.totalAcceptanceCriteria}`,
            'Total number of acceptance criteria across all modules',
            vscode.TreeItemCollapsibleState.None,
            'requirement'
        ));

        items.push(new StatusItem(
            `Total Tasks: ${this.projectStatus.totalTasks}`,
            'Total number of tasks across all modules',
            vscode.TreeItemCollapsibleState.None,
            'task'
        ));

        items.push(new StatusItem(
            `Completion: ${this.projectStatus.completionPercentage}%`,
            `${this.projectStatus.completedTasks} of ${this.projectStatus.totalTasks} tasks completed`,
            vscode.TreeItemCollapsibleState.None,
            'progress'
        ));

        // Task status breakdown
        items.push(new StatusItem(
            `✅ Completed: ${this.projectStatus.completedTasks}`,
            'Completed tasks',
            vscode.TreeItemCollapsibleState.None,
            'completed'
        ));

        items.push(new StatusItem(
            `🔄 In Progress: ${this.projectStatus.inProgressTasks}`,
            'Tasks currently in progress',
            vscode.TreeItemCollapsibleState.None,
            'inprogress'
        ));

        items.push(new StatusItem(
            `⏳ Pending: ${this.projectStatus.pendingTasks}`,
            'Pending tasks',
            vscode.TreeItemCollapsibleState.None,
            'pending'
        ));

        // Modules section
        items.push(new StatusItem(
            'Modules',
            `${this.projectStatus.modules.length} modules found`,
            vscode.TreeItemCollapsibleState.Expanded,
            'modules'
        ));

        return items;
    }

    private getModuleItems(): StatusItem[] {
        if (!this.projectStatus) return [];

        return this.projectStatus.modules.map(module => {
            const taskCounts = this.calculateModuleTaskCounts(module);
            const completionPercentage = taskCounts.total > 0 
                ? Math.round((taskCounts.completed / taskCounts.total) * 100) 
                : 0;

            return new StatusItem(
                module.name,
                `${completionPercentage}% complete (${taskCounts.completed}/${taskCounts.total} tasks)`,
                vscode.TreeItemCollapsibleState.Collapsed,
                'module'
            );
        });
    }

    private getModuleDetails(moduleName: string): StatusItem[] {
        if (!this.projectStatus) return [];

        const module = this.projectStatus.modules.find(m => m.name === moduleName);
        if (!module) return [];

        const items: StatusItem[] = [];
        const taskCounts = this.calculateModuleTaskCounts(module);

        items.push(new StatusItem(
            `Requirements: ${module.requirements.length}`,
            'Number of requirements in this module',
            vscode.TreeItemCollapsibleState.None,
            'requirement'
        ));

        items.push(new StatusItem(
            `Tasks: ${taskCounts.total}`,
            `${taskCounts.completed} completed, ${taskCounts.inProgress} in progress, ${taskCounts.pending} pending`,
            vscode.TreeItemCollapsibleState.Collapsed,
            'tasks',
            moduleName
        ));

        return items;
    }

    private getTaskItems(moduleName: string): StatusItem[] {
        if (!this.projectStatus) return [];

        const module = this.projectStatus.modules.find(m => m.name === moduleName);
        if (!module) return [];

        return module.tasks.map(task => this.createTaskItem(task));
    }

    private createTaskItem(task: Task): StatusItem {
        const statusIcon = this.getTaskStatusIcon(task.status);
        const label = `${statusIcon} ${task.title}`;
        const tooltip = `Requirements: ${task.requirements.join(', ') || 'None'}`;
        
        const collapsibleState = task.subtasks && task.subtasks.length > 0 
            ? vscode.TreeItemCollapsibleState.Collapsed 
            : vscode.TreeItemCollapsibleState.None;

        const item = new StatusItem(
            label,
            tooltip,
            collapsibleState,
            'task'
        );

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

    private getTaskStatusIcon(status: TaskStatus): string {
        switch (status) {
            case TaskStatus.COMPLETED:
                return '✅';
            case TaskStatus.IN_PROGRESS:
                return '🔄';
            case TaskStatus.PENDING:
                return '⏳';
            default:
                return '❓';
        }
    }

    private calculateModuleTaskCounts(module: ProjectModule): {
        total: number;
        completed: number;
        inProgress: number;
        pending: number;
    } {
        let total = 0;
        let completed = 0;
        let inProgress = 0;
        let pending = 0;

        const countTasks = (tasks: Task[]) => {
            for (const task of tasks) {
                total++;
                switch (task.status) {
                    case TaskStatus.COMPLETED:
                        completed++;
                        break;
                    case TaskStatus.IN_PROGRESS:
                        inProgress++;
                        break;
                    case TaskStatus.PENDING:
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

class StatusItem extends vscode.TreeItem {
    constructor(
        public readonly label: string,
        public readonly tooltip: string,
        public readonly collapsibleState: vscode.TreeItemCollapsibleState,
        public readonly contextValue: string,
        public readonly moduleContext?: string
    ) {
        super(label, collapsibleState);
        this.tooltip = tooltip;
        this.contextValue = contextValue;
    }
}