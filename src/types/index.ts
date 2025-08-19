export interface Task {
    id: string;
    title: string;
    status: TaskStatus;
    requirements: string[];
    filePath: string;
    lineNumber: number;
    subtasks?: Task[];
}

export enum TaskStatus {
    PENDING = 'pending',
    IN_PROGRESS = 'in_progress',
    COMPLETED = 'completed'
}

export interface Requirement {
    id: string;
    title: string;
    description: string;
    filePath: string;
    acceptanceCriteria: string[];
    isAcceptanceCriteria?: boolean;
}

export enum ProjectPhase {
    REQUIREMENTS = 'requirements',
    DESIGN = 'design',
    TASKS = 'tasks'
}

export interface ProjectModule {
    name: string;
    path: string;
    requirements: Requirement[];
    tasks: Task[];
    requirementsFile?: string;
    tasksFile?: string;
    designFile?: string;
    phase: ProjectPhase;
    requirementsCoverage: RequirementCoverage;
}

export interface RequirementCoverage {
    totalRequirements: number;
    coveredRequirements: number;
    uncoveredRequirements: string[];
    coveragePercentage: number;
}

export interface ProjectStatus {
    totalRequirements: number;
    totalAcceptanceCriteria: number;
    totalTasks: number;
    completedTasks: number;
    inProgressTasks: number;
    pendingTasks: number;
    modules: ProjectModule[];
    lastUpdated: Date;
    completionPercentage: number;
    overallRequirementsCoverage: RequirementCoverage;
    hasValidData: boolean;
    errorMessage?: string;
}

export interface TaskStatusCount {
    [TaskStatus.PENDING]: number;
    [TaskStatus.IN_PROGRESS]: number;
    [TaskStatus.COMPLETED]: number;
}

export interface ModuleProgress {
    moduleName: string;
    totalTasks: number;
    completedTasks: number;
    inProgressTasks: number;
    pendingTasks: number;
    completionPercentage: number;
    requirements: number;
    acceptanceCriteria: number;
    phase: ProjectPhase;
    requirementsCoverage: RequirementCoverage;
}

export interface CacheData {
    projectStatus: ProjectStatus;
    lastAnalyzed: Date;
    fileHashes: { [filePath: string]: string };
}