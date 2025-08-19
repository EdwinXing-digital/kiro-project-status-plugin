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
exports.ProjectAnalyzer = void 0;
const vscode = __importStar(require("vscode"));
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const types_1 = require("../types");
const MarkdownParser_1 = require("./MarkdownParser");
class ProjectAnalyzer {
    constructor(cacheManager) {
        this.cacheManager = cacheManager;
        this._onStatusChanged = new vscode.EventEmitter();
        this.onStatusChanged = this._onStatusChanged.event;
        this.markdownParser = new MarkdownParser_1.MarkdownParser();
    }
    async analyzeProject() {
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
        }
        catch (error) {
            console.error('Error analyzing project:', error);
            return this.createEmptyProjectStatus(`Error analyzing project: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }
    async analyzeModules(specsPath) {
        const modules = [];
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
    async analyzeModule(name, modulePath) {
        const requirementsFile = path.join(modulePath, 'requirements.md');
        const tasksFile = path.join(modulePath, 'tasks.md');
        const designFile = path.join(modulePath, 'design.md');
        const hasRequirements = fs.existsSync(requirementsFile);
        const hasTasks = fs.existsSync(tasksFile);
        const hasDesign = fs.existsSync(designFile);
        // Include modules even if they don't have requirements or tasks files
        // This provides better user feedback
        const requirements = [];
        const tasks = [];
        try {
            if (hasRequirements) {
                const requirementsContent = fs.readFileSync(requirementsFile, 'utf-8');
                requirements.push(...this.markdownParser.parseRequirements(requirementsContent, requirementsFile));
            }
            if (hasTasks) {
                const tasksContent = fs.readFileSync(tasksFile, 'utf-8');
                tasks.push(...this.markdownParser.parseTasks(tasksContent, tasksFile));
            }
        }
        catch (error) {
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
    calculateProjectStatus(modules) {
        let totalRequirements = 0;
        let totalAcceptanceCriteria = 0;
        let totalTasks = 0;
        let completedTasks = 0;
        let inProgressTasks = 0;
        let pendingTasks = 0;
        let totalCoveredRequirements = 0;
        const allUncoveredRequirements = [];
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
                }
                catch (error) {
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
        const overallRequirementsCoverage = {
            totalRequirements: totalAcceptanceCriteria,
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
    countTasksByStatus(tasks) {
        let total = 0;
        let completed = 0;
        let inProgress = 0;
        let pending = 0;
        const countTask = (task) => {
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
    async getCachedProjectStatus() {
        return await this.cacheManager.getProjectStatus();
    }
    calculateModuleProgress(module) {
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
    getModuleStatus(module, completionPercentage) {
        if (completionPercentage === 100) {
            return 'completed';
        }
        else if (completionPercentage > 0) {
            return 'in-progress';
        }
        else if (module.tasks.length > 0) {
            return 'pending';
        }
        else {
            return 'not-started';
        }
    }
    getModuleProgress(moduleName) {
        // This method can be implemented to get specific module progress
        // For now, return null as it would require the current project status
        return null;
    }
    createEmptyProjectStatus(errorMessage) {
        const emptyRequirementsCoverage = {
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
    determineProjectPhase(hasRequirements, hasDesign, hasTasks, tasks) {
        // Phase logic:
        // 1. If design.md exists under same folder, requirements phase is ready
        // 2. If tasks.md exists under same folder, design phase is ready
        // 3. If one of task is complete or in progress, tasks phase is ready
        const hasActiveTask = tasks.some(task => task.status === types_1.TaskStatus.COMPLETED || task.status === types_1.TaskStatus.IN_PROGRESS);
        if (hasActiveTask) {
            return types_1.ProjectPhase.TASKS;
        }
        else if (hasTasks) {
            return types_1.ProjectPhase.DESIGN;
        }
        else if (hasDesign) {
            return types_1.ProjectPhase.REQUIREMENTS;
        }
        else {
            return types_1.ProjectPhase.REQUIREMENTS; // Default phase
        }
    }
    calculateRequirementCoverage(requirements, tasks) {
        if (requirements.length === 0) {
            return {
                totalRequirements: 0,
                coveredRequirements: 0,
                uncoveredRequirements: [],
                coveragePercentage: 0
            };
        }
        // Get all requirement IDs that are referenced by tasks
        const coveredRequirementIds = new Set();
        const getAllTaskRequirements = (taskList) => {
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
exports.ProjectAnalyzer = ProjectAnalyzer;
//# sourceMappingURL=ProjectAnalyzer.js.map