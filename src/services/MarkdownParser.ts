import { Requirement, Task, TaskStatus } from '../types';

export class MarkdownParser {
    parseRequirements(content: string, filePath: string): Requirement[] {
        const requirements: Requirement[] = [];
        const lines = content.split('\n');
        let currentRequirement: Partial<Requirement> | null = null;
        let inAcceptanceCriteria = false;
        let acceptanceCriteria: string[] = [];
        let acceptanceCriteriaCounter = 0;

        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();

            // Check for requirement headers (### Requirement X:)
            const requirementMatch = line.match(/^###\s+Requirement\s+(\d+(?:\.\d+)*):?\s*(.*)/);
            if (requirementMatch) {
                // Save previous requirement if exists
                if (currentRequirement && currentRequirement.id) {
                    requirements.push({
                        ...currentRequirement,
                        acceptanceCriteria
                    } as Requirement);
                }

                // Start new requirement
                currentRequirement = {
                    id: requirementMatch[1],
                    title: requirementMatch[2] || '',
                    description: '',
                    filePath
                };
                acceptanceCriteria = [];
                acceptanceCriteriaCounter = 0;
                inAcceptanceCriteria = false;
                continue;
            }

            // Check for acceptance criteria section
            if (line.includes('Acceptance Criteria') || line.includes('#### Acceptance Criteria')) {
                inAcceptanceCriteria = true;
                acceptanceCriteriaCounter = 0;
                continue;
            }

            // Check for user story section
            if (line.startsWith('**User Story:**')) {
                if (currentRequirement) {
                    currentRequirement.description = line.replace('**User Story:**', '').trim();
                }
                continue;
            }

            // Collect acceptance criteria
            if (inAcceptanceCriteria && currentRequirement) {
                if (line.match(/^\d+\./)) {
                    acceptanceCriteriaCounter++;
                    const acId = `${currentRequirement.id}.${acceptanceCriteriaCounter}`;
                    acceptanceCriteria.push(`${acId}: ${line}`);
                    
                    // Create individual acceptance criteria entries (marked as AC)
                    requirements.push({
                        id: acId,
                        title: line,
                        description: line,
                        acceptanceCriteria: [line],
                        filePath,
                        isAcceptanceCriteria: true
                    });
                } else if (line.startsWith('WHEN') || line.startsWith('IF') || line.startsWith('THEN')) {
                    acceptanceCriteria.push(line);
                } else if (line.startsWith('###') || line.startsWith('##')) {
                    // End of acceptance criteria section
                    inAcceptanceCriteria = false;
                }
            }

            // Collect description if we're in a requirement but not in acceptance criteria
            if (currentRequirement && !inAcceptanceCriteria && line && !line.startsWith('#') && !line.startsWith('**')) {
                if (currentRequirement.description) {
                    currentRequirement.description += ' ' + line;
                } else {
                    currentRequirement.description = line;
                }
            }
        }

        // Save the last requirement
        if (currentRequirement && currentRequirement.id) {
            requirements.push({
                ...currentRequirement,
                acceptanceCriteria
            } as Requirement);
        }

        return requirements;
    }

    parseTasks(content: string, filePath: string): Task[] {
        const tasks: Task[] = [];
        const lines = content.split('\n');
        let currentTask: Partial<Task> | null = null;
        let taskStack: Task[] = [];
        let taskContent = '';

        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            const trimmedLine = line.trim();

            // Skip empty lines and headers
            if (!trimmedLine || trimmedLine.startsWith('#')) {
                continue;
            }

            // Check for task items (- [ ], - [x], - [-])
            const taskMatch = line.match(/^(\s*)- \[([x\s-])\]\s*(.+)/);
            if (taskMatch) {
                const indentation = taskMatch[1].length;
                const statusChar = taskMatch[2];
                const title = taskMatch[3].trim();

                // Determine task status
                let status: TaskStatus;
                switch (statusChar) {
                    case 'x':
                        status = TaskStatus.COMPLETED;
                        break;
                    case '-':
                        status = TaskStatus.IN_PROGRESS;
                        break;
                    default:
                        status = TaskStatus.PENDING;
                        break;
                }

                // Collect task content for requirement extraction
                taskContent = title;
                let j = i + 1;
                while (j < lines.length && !lines[j].match(/^\s*- \[([x\s-])\]/)) {
                    if (lines[j].trim()) {
                        taskContent += ' ' + lines[j].trim();
                    }
                    j++;
                }

                // Extract requirements references from full task content
                const requirements = this.extractRequirements(taskContent);
                const cleanTitle = this.cleanTaskTitle(title);

                const task: Task = {
                    id: this.generateTaskId(cleanTitle, i),
                    title: cleanTitle,
                    status,
                    requirements,
                    filePath,
                    lineNumber: i + 1,
                    subtasks: []
                };

                // Determine task hierarchy based on indentation
                const level = Math.floor(indentation / 2);
                
                if (level === 0) {
                    // Top-level task
                    tasks.push(task);
                    taskStack = [task];
                } else {
                    // Subtask - find the appropriate parent
                    while (taskStack.length > level) {
                        taskStack.pop();
                    }
                    
                    if (taskStack.length > 0) {
                        const parent = taskStack[taskStack.length - 1];
                        if (!parent.subtasks) {
                            parent.subtasks = [];
                        }
                        parent.subtasks.push(task);
                        taskStack.push(task);
                    } else {
                        // Fallback: treat as top-level task
                        tasks.push(task);
                        taskStack = [task];
                    }
                }
            }
        }

        return tasks;
    }

    private extractRequirements(title: string): string[] {
        const requirements: string[] = [];
        const matches = title.match(/_Requirements?:\s*([\d\.\s,-]+)_/gi);
        
        if (matches) {
            for (const match of matches) {
                const reqText = match.replace(/_Requirements?:\s*/i, '').replace(/_$/, '');
                const reqNumbers = reqText.split(/[,\s]+/).filter(r => r.trim());
                
                // Process each reference, handling ranges like "1.1-1.8"
                for (const ref of reqNumbers) {
                    if (ref.includes('-')) {
                        // Handle range notation like "1.1-1.8"
                        const [start, end] = ref.split('-');
                        const [startReq, startAC] = start.split('.').map(Number);
                        const [endReq, endAC] = end.split('.').map(Number);
                        
                        if (startReq === endReq) {
                            // Same requirement, expand AC range
                            for (let ac = startAC; ac <= endAC; ac++) {
                                requirements.push(`${startReq}.${ac}`);
                            }
                        } else {
                            // Different requirements, add both endpoints
                            requirements.push(start, end);
                        }
                    } else {
                        requirements.push(ref);
                    }
                }
            }
        }

        return requirements;
    }

    private parseRequirementReferences(content: string): string[] {
        const references: string[] = [];
        
        // Look for patterns like "Requirements: 2.1, 6.6" or "_Requirements: 2.1, 6.6_" or "1.1-1.8"
        const requirementPattern = /_?Requirements?:\s*([\d.,\s-]+)_?/gi;
        let match;
        
        while ((match = requirementPattern.exec(content)) !== null) {
            const refs = match[1].split(',').map(ref => ref.trim()).filter(ref => ref);
            
            // Process each reference, handling ranges like "1.1-1.8"
            for (const ref of refs) {
                if (ref.includes('-')) {
                    // Handle range notation like "1.1-1.8"
                    const [start, end] = ref.split('-');
                    const [startReq, startAC] = start.split('.').map(Number);
                    const [endReq, endAC] = end.split('.').map(Number);
                    
                    if (startReq === endReq) {
                        // Same requirement, expand AC range
                        for (let ac = startAC; ac <= endAC; ac++) {
                            references.push(`${startReq}.${ac}`);
                        }
                    } else {
                        // Different requirements, add both endpoints
                        references.push(start, end);
                    }
                } else {
                    references.push(ref);
                }
            }
        }
        
        return references;
    }

    private cleanTaskTitle(title: string): string {
        // Remove requirements references and clean up the title
        return title
            .replace(/_Requirements?:\s*[\d\.\s,]+_/gi, '')
            .replace(/\s+/g, ' ')
            .trim();
    }

    private generateTaskId(title: string, lineNumber: number): string {
        const cleanTitle = title.toLowerCase()
            .replace(/[^a-z0-9\s]/g, '')
            .replace(/\s+/g, '-')
            .substring(0, 30);
        return `${cleanTitle}-${lineNumber}`;
    }
}