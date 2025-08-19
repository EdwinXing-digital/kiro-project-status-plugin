import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import { ProjectStatus, ProjectModule, Requirement, Task, TaskStatus, TaskStatusCount, ProjectPhase, RequirementCoverage, ModuleProgress } from '../types';
import { CacheManager } from './CacheManager';
import { MarkdownParser } from './MarkdownParser';

export class ProjectAnalyzer {
    private markdownParser: MarkdownParser;
    private _onStatusChanged = new vscode.EventEmitter<ProjectStatus>();
    public readonly onStatusChanged = this._onStatusChanged.event;

    constructor(private cacheManager: CacheManager) {
        this.markdownParser = new MarkdownParser();
    }

    async analyzeProject(): Promise<ProjectStatus> {
        try {
            const workspaceFolders = vscode.workspace.workspaceFolders;
            if (!workspaceFolders || workspaceFolders.length === 0) {
                return this.createEmptyProjectStatus('No workspace folder found');
            }

            const workspaceRoot = workspaceFolders[0].uri.fsPath;
            const specsPath = path.join(workspaceRoot, '.kiro', 'specs');

            if (!fs.existsSync(specsPath)) {
                console.log('❌ No .kiro/specs folder found at:', specsPath);
                return this.createEmptyProjectStatus('No .kiro/specs folder found. Please create the folder structure to track your project status.');
            }
            console.log('✅ .kiro/specs folder exists');

            const modules = await this.analyzeModules(specsPath);
            console.log('📊 Found modules:', modules.length);
            console.log('📋 Module names:', modules.map(m => m.name));
            
            const projectStatus = this.calculateProjectStatus(modules);
            console.log('📈 Project status calculated:', {
                hasValidData: projectStatus.hasValidData,
                modulesCount: projectStatus.modules.length,
                totalRequirements: projectStatus.totalRequirements,
                totalTasks: projectStatus.totalTasks
            });

            // Cache the result
            await this.cacheManager.saveProjectStatus(projectStatus);

            // Emit status change event
            this._onStatusChanged.fire(projectStatus);

            return projectStatus;
        } catch (error) {
            console.error('Error analyzing project:', error);
            return this.createEmptyProjectStatus(`Error analyzing project: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    private async analyzeModules(specsPath: string): Promise<ProjectModule[]> {
        const modules: ProjectModule[] = [];
        const entries = fs.readdirSync(specsPath, { withFileTypes: true });

        for (const entry of entries) {
            if (entry.isDirectory()) {
                const modulePath = path.join(specsPath, entry.name);
                const module = await this.analyzeModule(entry.name, modulePath);
                if (module) {
                    modules.push(module);
                }
            }
        }

        return modules;
    }

    private async analyzeModule(name: string, modulePath: string): Promise<ProjectModule | null> {
        const requirementsFile = path.join(modulePath, 'requirements.md');
        const tasksFile = path.join(modulePath, 'tasks.md');
        const designFile = path.join(modulePath, 'design.md');

        const hasRequirements = fs.existsSync(requirementsFile);
        const hasTasks = fs.existsSync(tasksFile);
        const hasDesign = fs.existsSync(designFile);

        // Include modules even if they don't have requirements or tasks files
        // This provides better user feedback
        const requirements: Requirement[] = [];
        const tasks: Task[] = [];

        try {
            if (hasRequirements) {
                const requirementsContent = fs.readFileSync(requirementsFile, 'utf-8');
                requirements.push(...this.markdownParser.parseRequirements(requirementsContent, requirementsFile));
            }

            if (hasTasks) {
                const tasksContent = fs.readFileSync(tasksFile, 'utf-8');
                tasks.push(...this.markdownParser.parseTasks(tasksContent, tasksFile));
            }
        } catch (error) {
            console.warn(`Error parsing files for module ${name}:`, error);
        }

        // Determine project phase
        const phase = this.determineProjectPhase(hasRequirements, hasDesign, hasTasks, tasks);
        
        // Calculate requirement coverage
        const requirementsCoverage = this.calculateRequirementCoverage(requirements, tasks);

        return {
            name,
            path: modulePath,
            requirements,
            tasks,
            requirementsFile: hasRequirements ? requirementsFile : undefined,
            tasksFile: hasTasks ? tasksFile : undefined,
            designFile: hasDesign ? designFile : undefined,
            phase,
            requirementsCoverage
        };
    }

    private calculateProjectStatus(modules: ProjectModule[]): ProjectStatus {
        let totalRequirements = 0;
        let totalAcceptanceCriteria = 0;
        let totalTasks = 0;
        let completedTasks = 0;
        let inProgressTasks = 0;
        let pendingTasks = 0;
        let totalCoveredRequirements = 0;
        const allUncoveredRequirements: string[] = [];

        for (const module of modules) {
            // Count main requirements vs acceptance criteria separately
            const mainRequirements = module.requirements.filter(req => !req.isAcceptanceCriteria);
            const acceptanceCriteria = module.requirements.filter(req => req.isAcceptanceCriteria);
            
            totalRequirements += mainRequirements.length;
            totalAcceptanceCriteria += acceptanceCriteria.length;
            
            const taskCounts = this.countTasksByStatus(module.tasks);
            totalTasks += taskCounts.total;
            completedTasks += taskCounts.completed;
            inProgressTasks += taskCounts.inProgress;
            pendingTasks += taskCounts.pending;
            
            // Aggregate requirement coverage
            totalCoveredRequirements += module.requirementsCoverage.coveredRequirements;
            // Parse JSON strings and add module name to the object
            module.requirementsCoverage.uncoveredRequirements.forEach(reqStr => {
                try {
                    const req = JSON.parse(reqStr);
                    req.moduleName = module.name;
                    allUncoveredRequirements.push(JSON.stringify(req));
                } catch (error) {
                    console.warn('Failed to parse uncovered requirement:', reqStr, error);
                    // Fallback: create a simple object
                    allUncoveredRequirements.push(JSON.stringify({
                        id: reqStr,
                        title: reqStr,
                        moduleName: module.name,
                        filePath: '',
                        isAcceptanceCriteria: false
                    }));
                }
            });
        }

        const completionPercentage = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
        const overallCoveragePercentage = totalAcceptanceCriteria > 0 ? Math.round((totalCoveredRequirements / totalAcceptanceCriteria) * 100) : 0;

        const overallRequirementsCoverage: RequirementCoverage = {
            totalRequirements: totalAcceptanceCriteria, // Use AC count for coverage calculation
            coveredRequirements: totalCoveredRequirements,
            uncoveredRequirements: allUncoveredRequirements,
            coveragePercentage: overallCoveragePercentage
        };

        return {
            totalRequirements,
            totalAcceptanceCriteria,
            totalTasks,
            completedTasks,
            inProgressTasks,
            pendingTasks,
            modules,
            lastUpdated: new Date(),
            completionPercentage,
            overallRequirementsCoverage,
            hasValidData: modules.length > 0,
            errorMessage: undefined
        };
    }

    private countTasksByStatus(tasks: Task[]): {
        total: number;
        completed: number;
        inProgress: number;
        pending: number;
    } {
        let total = 0;
        let completed = 0;
        let inProgress = 0;
        let pending = 0;

        const countTask = (task: Task) => {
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

            // Count subtasks recursively
            if (task.subtasks) {
                for (const subtask of task.subtasks) {
                    const subtaskCounts = this.countTasksByStatus([subtask]);
                    total += subtaskCounts.total;
                    completed += subtaskCounts.completed;
                    inProgress += subtaskCounts.inProgress;
                    pending += subtaskCounts.pending;
                }
            }
        };

        tasks.forEach(countTask);

        return { total, completed, inProgress, pending };
    }

    async getCachedProjectStatus(): Promise<ProjectStatus | null> {
        return await this.cacheManager.getProjectStatus();
    }

    private calculateModuleProgress(module: ProjectModule): ModuleProgress {
        const taskCounts = this.countTasksByStatus(module.tasks);
        const completionPercentage = taskCounts.total > 0 ? Math.round((taskCounts.completed / taskCounts.total) * 100) : 0;
        
        // Count main requirements vs acceptance criteria separately
        const mainRequirements = module.requirements.filter(req => !req.isAcceptanceCriteria);
        const acceptanceCriteria = module.requirements.filter(req => req.isAcceptanceCriteria);
        
        return {
            moduleName: module.name,
            requirements: mainRequirements.length,
            acceptanceCriteria: acceptanceCriteria.length,
            totalTasks: taskCounts.total,
            completedTasks: taskCounts.completed,
            inProgressTasks: taskCounts.inProgress,
            pendingTasks: taskCounts.pending,
            completionPercentage,
            phase: module.phase,
            requirementsCoverage: module.requirementsCoverage
        };
    }

    private getModuleStatus(module: ProjectModule, completionPercentage: number): string {
        if (completionPercentage === 100) {
            return 'completed';
        } else if (completionPercentage > 0) {
            return 'in-progress';
        } else if (module.tasks.length > 0) {
            return 'pending';
        } else {
            return 'not-started';
        }
    }

    getModuleProgress(moduleName: string): any {
        // This method can be implemented to get specific module progress
        // For now, return null as it would require the current project status
        return null;
    }

    private createEmptyProjectStatus(errorMessage: string): ProjectStatus {
        const emptyRequirementsCoverage: RequirementCoverage = {
            totalRequirements: 0,
            coveredRequirements: 0,
            uncoveredRequirements: [],
            coveragePercentage: 0
        };

        return {
            totalRequirements: 0,
            totalAcceptanceCriteria: 0,
            totalTasks: 0,
            completedTasks: 0,
            inProgressTasks: 0,
            pendingTasks: 0,
            modules: [],
            lastUpdated: new Date(),
            completionPercentage: 0,
            overallRequirementsCoverage: emptyRequirementsCoverage,
            hasValidData: false,
            errorMessage
        };
    }

    private determineProjectPhase(hasRequirements: boolean, hasDesign: boolean, hasTasks: boolean, tasks: Task[]): ProjectPhase {
        // Phase logic:
        // 1. If design.md exists under same folder, requirements phase is ready
        // 2. If tasks.md exists under same folder, design phase is ready
        // 3. If one of task is complete or in progress, tasks phase is ready
        
        const hasActiveTask = tasks.some(task => 
            task.status === TaskStatus.COMPLETED || task.status === TaskStatus.IN_PROGRESS
        );

        if (hasActiveTask) {
            return ProjectPhase.TASKS;
        } else if (hasTasks) {
            return ProjectPhase.DESIGN;
        } else if (hasDesign) {
            return ProjectPhase.REQUIREMENTS;
        } else {
            return ProjectPhase.REQUIREMENTS; // Default phase
        }
    }

    private calculateRequirementCoverage(requirements: Requirement[], tasks: Task[]): RequirementCoverage {
        if (requirements.length === 0) {
            return {
                totalRequirements: 0,
                coveredRequirements: 0,
                uncoveredRequirements: [],
                coveragePercentage: 0
            };
        }

        // Get all requirement IDs that are referenced by tasks
        const coveredRequirementIds = new Set<string>();
        const getAllTaskRequirements = (taskList: Task[]) => {
            for (const task of taskList) {
                task.requirements.forEach(reqId => {
                    coveredRequirementIds.add(reqId.trim());
                    // Also add the base requirement ID if this is a sub-requirement (e.g., 1.1 -> 1)
                    const baseReqId = reqId.split('.')[0];
                    if (baseReqId !== reqId) {
                        coveredRequirementIds.add(baseReqId);
                    }
                });
                if (task.subtasks) {
                    getAllTaskRequirements(task.subtasks);
                }
            }
        };
        getAllTaskRequirements(tasks);

        // Debug logging
        console.log('Requirements found:', requirements.map(r => r.id));
        console.log('Task requirements found:', Array.from(coveredRequirementIds));

        // Only count acceptance criteria (requirements with dots) for coverage calculation
        // This gives a more accurate representation of actual requirement coverage
        const acceptanceCriteriaRequirements = requirements.filter(req => req.id.includes('.'));
        
        if (acceptanceCriteriaRequirements.length === 0) {
            // Fallback to main requirements if no acceptance criteria found
            const uncoveredRequirements = requirements
                .filter(req => !coveredRequirementIds.has(req.id))
                .map(req => {
                    return {
                        id: req.id,
                        title: req.title,
                        filePath: req.filePath,
                        isAcceptanceCriteria: false
                    };
                });
            const coveredCount = requirements.length - uncoveredRequirements.length;
            const coveragePercentage = Math.round((coveredCount / requirements.length) * 100);
            
            return {
                totalRequirements: requirements.length,
                coveredRequirements: coveredCount,
                uncoveredRequirements: uncoveredRequirements.map(req => JSON.stringify(req)),
                coveragePercentage
            };
        }
        
        // Find uncovered acceptance criteria requirements with enhanced information
        const uncoveredRequirements = acceptanceCriteriaRequirements
            .filter(req => !coveredRequirementIds.has(req.id))
            .map(req => {
                // Parse requirement ID to get parent requirement
                const parts = req.id.split('.');
                const parentReqId = parts[0];
                const acNumber = parts[1];
                
                // Find parent requirement
                const parentReq = requirements.find(r => r.id === parentReqId);
                
                return {
                    id: req.id,
                    title: req.title,
                    filePath: req.filePath,
                    parentId: parentReqId,
                    parentTitle: parentReq?.title || `Requirement ${parentReqId}`,
                    acNumber: acNumber,
                    isAcceptanceCriteria: true
                };
            });

        const coveredCount = acceptanceCriteriaRequirements.length - uncoveredRequirements.length;
        const coveragePercentage = Math.round((coveredCount / acceptanceCriteriaRequirements.length) * 100);

        return {
            totalRequirements: acceptanceCriteriaRequirements.length,
            coveredRequirements: coveredCount,
            uncoveredRequirements: uncoveredRequirements.map(req => JSON.stringify(req)),
            coveragePercentage
        };
    }
}