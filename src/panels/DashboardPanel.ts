import * as vscode from 'vscode';
import { ProjectAnalyzer } from '../services/ProjectAnalyzer';
import { ProjectStatus, ModuleProgress, TaskStatus, ProjectPhase } from '../types';

export class DashboardPanel {
    public static currentPanel: DashboardPanel | undefined;
    public static readonly viewType = 'projectStatusDashboard';

    private readonly _panel: vscode.WebviewPanel;
    private readonly _extensionUri: vscode.Uri;
    private _disposables: vscode.Disposable[] = [];

    public static createOrShow(extensionUri: vscode.Uri, projectAnalyzer: ProjectAnalyzer) {
        const column = vscode.window.activeTextEditor
            ? vscode.window.activeTextEditor.viewColumn
            : undefined;

        // If we already have a panel, show it.
        if (DashboardPanel.currentPanel) {
            DashboardPanel.currentPanel._panel.reveal(column);
            DashboardPanel.currentPanel._updateContent(projectAnalyzer);
            return;
        }

        // Otherwise, create a new panel.
        const panel = vscode.window.createWebviewPanel(
            DashboardPanel.viewType,
            'Project Status Dashboard',
            column || vscode.ViewColumn.One,
            {
                enableScripts: true,
                localResourceRoots: [extensionUri]
            }
        );

        DashboardPanel.currentPanel = new DashboardPanel(panel, extensionUri, projectAnalyzer);
    }

    private constructor(
        panel: vscode.WebviewPanel,
        extensionUri: vscode.Uri,
        private projectAnalyzer: ProjectAnalyzer
    ) {
        this._panel = panel;
        this._extensionUri = extensionUri;

        // Set the webview's initial html content
        this._updateContent(projectAnalyzer);

        // Listen for when the panel is disposed
        // This happens when the user closes the panel or when the panel is closed programmatically
        this._panel.onDidDispose(() => this.dispose(), null, this._disposables);

        // Handle messages from the webview
        this._panel.webview.onDidReceiveMessage(
            async (message) => {
                switch (message.command) {
                    case 'refresh':
                        await this.projectAnalyzer.analyzeProject();
                        this._updateContent(this.projectAnalyzer);
                        return;
                    case 'openFile':
                        const uri = vscode.Uri.file(message.filePath);
                        const options: vscode.TextDocumentShowOptions = {};
                        if (message.lineNumber) {
                            options.selection = new vscode.Range(
                                message.lineNumber - 1, 0,
                                message.lineNumber - 1, 0
                            );
                        }
                        vscode.window.showTextDocument(uri, options);
                        return;
                    case 'openFileAtRequirement':
                        await this._openFileAtRequirement(message.filePath, message.requirementId);
                        return;
                }
            },
            null,
            this._disposables
        );
    }

    private async _updateContent(projectAnalyzer: ProjectAnalyzer) {
        try {
            const projectStatus = await projectAnalyzer.getCachedProjectStatus() || await projectAnalyzer.analyzeProject();
            this._panel.webview.html = this._getHtmlForWebview(projectStatus);
        } catch (error) {
            console.error('Failed to update dashboard content:', error);
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            const emptyStatus = this._createEmptyProjectStatus(errorMessage);
            this._panel.webview.html = this._getHtmlForWebview(emptyStatus);
        }
    }

    private _getHtmlForWebview(projectStatus: ProjectStatus): string {
        const moduleProgress = this._calculateModuleProgress(projectStatus);
        const taskStatusData = this._getTaskStatusData(projectStatus);
        
        return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Project Status Dashboard</title>
    <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.js"></script>
    <style>
        body {
            font-family: var(--vscode-font-family);
            color: var(--vscode-foreground);
            background-color: var(--vscode-editor-background);
            margin: 0;
            padding: 20px;
        }
        .header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 30px;
            padding-bottom: 20px;
            border-bottom: 1px solid var(--vscode-panel-border);
        }
        .refresh-btn {
            background-color: var(--vscode-button-background);
            color: var(--vscode-button-foreground);
            border: none;
            padding: 8px 16px;
            border-radius: 4px;
            cursor: pointer;
        }
        .refresh-btn:hover {
            background-color: var(--vscode-button-hoverBackground);
        }
        .stats-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
            margin-bottom: 30px;
        }
        .stat-card {
            background-color: var(--vscode-editor-background);
            border: 1px solid var(--vscode-panel-border);
            border-radius: 8px;
            padding: 20px;
            text-align: center;
        }
        .stat-number {
            font-size: 2em;
            font-weight: bold;
            margin-bottom: 5px;
        }
        .stat-label {
            color: var(--vscode-descriptionForeground);
            font-size: 0.9em;
        }
        .charts-container {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 30px;
            margin-bottom: 30px;
        }
        .chart-container {
            background: linear-gradient(135deg, var(--vscode-editor-background) 0%, var(--vscode-sideBar-background) 100%);
            border: 1px solid var(--vscode-panel-border);
            border-radius: 12px;
            padding: 24px;
            min-height: 400px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
            transition: transform 0.2s ease, box-shadow 0.2s ease;
        }
        .chart-container:hover {
            transform: translateY(-2px);
            box-shadow: 0 6px 20px rgba(0, 0, 0, 0.15);
        }
        .chart-container.full-width {
            grid-column: 1 / -1;
            min-height: 450px;
        }
        .chart-container.full-width .chart-wrapper {
            height: 380px;
        }
        .chart-title {
            font-size: 1.3em;
            font-weight: 600;
            margin-bottom: 20px;
            text-align: center;
            color: var(--vscode-foreground);
            border-bottom: 2px solid var(--vscode-panel-border);
            padding-bottom: 10px;
        }
        .chart-wrapper {
            position: relative;
            height: 320px;
            width: 100%;
            background: rgba(255, 255, 255, 0.02);
            border-radius: 8px;
            padding: 10px;
        }
        canvas {
            max-width: 100%;
            max-height: 100%;
        }
        .modules-table {
            width: 100%;
            border-collapse: collapse;
            background-color: var(--vscode-editor-background);
            border: 1px solid var(--vscode-panel-border);
            border-radius: 8px;
            overflow: hidden;
        }
        .modules-table th,
        .modules-table td {
            padding: 12px;
            text-align: left;
            border-bottom: 1px solid var(--vscode-panel-border);
        }
        .modules-table th {
            background-color: var(--vscode-list-hoverBackground);
            font-weight: bold;
        }
        .progress-bar {
            width: 100%;
            height: 20px;
            background-color: var(--vscode-progressBar-background);
            border-radius: 10px;
            overflow: hidden;
        }
        .progress-fill {
            height: 100%;
            background-color: var(--vscode-progressBar-background);
            transition: width 0.3s ease;
        }
        .module-link {
            color: var(--vscode-textLink-foreground);
            cursor: pointer;
            text-decoration: underline;
        }
        .module-link:hover {
            color: var(--vscode-textLink-activeForeground);
        }
        .last-updated {
            color: var(--vscode-descriptionForeground);
            font-size: 0.9em;
            text-align: center;
            margin-top: 20px;
        }
        .info-message {
            background-color: var(--vscode-inputValidation-infoBackground);
            border: 1px solid var(--vscode-inputValidation-infoBorder);
            border-radius: 8px;
            padding: 20px;
            margin-bottom: 20px;
            display: flex;
            align-items: center;
            gap: 10px;
        }
        .info-icon {
            font-size: 1.5em;
        }
        .info-text {
            flex: 1;
        }
        .module-info {
            display: flex;
            flex-direction: column;
            gap: 5px;
        }
        .module-phase {
            margin-top: 5px;
        }
        .phase-badge {
            padding: 2px 8px;
            border-radius: 12px;
            font-size: 0.8em;
            font-weight: bold;
            text-transform: uppercase;
        }
        .phase-requirements {
            background-color: #FF9800;
            color: white;
        }
        .phase-design {
            background-color: #2196F3;
            color: white;
        }
        .phase-tasks {
            background-color: #4CAF50;
            color: white;
        }
        .requirement-info {
            display: flex;
            flex-direction: column;
            gap: 2px;
        }
        .coverage-text {
            font-size: 0.8em;
            color: var(--vscode-descriptionForeground);
        }
        .coverage-info {
            display: flex;
            flex-direction: column;
            gap: 5px;
            align-items: center;
        }
        .coverage-percentage {
            font-weight: bold;
            font-size: 0.9em;
        }
        .coverage-bar {
            width: 80px;
            height: 8px;
            background-color: var(--vscode-progressBar-background);
            border-radius: 4px;
            overflow: hidden;
        }
        .coverage-fill {
            height: 100%;
            transition: width 0.3s ease;
        }
        .phase-status {
            font-size: 0.75em;
            color: var(--vscode-descriptionForeground);
            margin-top: 3px;
        }
        .uncovered-requirements {
            max-height: 300px;
            overflow-y: auto;
            padding: 10px;
        }
        .uncovered-item {
            padding: 8px;
            margin-bottom: 5px;
            background-color: var(--vscode-list-hoverBackground);
            border-radius: 4px;
            border-left: 3px solid #FF9800;
        }
        
        .requirement-group {
            margin-bottom: 12px;
            border: 1px solid var(--vscode-panel-border);
            border-radius: 6px;
            overflow: hidden;
        }
        
        .requirement-parent {
            background-color: var(--vscode-editor-background);
            padding: 10px 12px;
            border-bottom: 1px solid var(--vscode-panel-border);
            cursor: pointer;
            display: flex;
            align-items: center;
            font-weight: 500;
        }
        
        .requirement-parent:hover {
            background-color: var(--vscode-list-hoverBackground);
        }
        
        .requirement-toggle {
            margin-right: 8px;
            font-size: 12px;
            color: var(--vscode-foreground);
            user-select: none;
        }
        
        .requirement-parent-info {
            flex: 1;
        }
        
        .requirement-parent-title {
            font-size: 0.95em;
            color: var(--vscode-foreground);
        }
        
        .requirement-parent-id {
            font-size: 0.85em;
            color: var(--vscode-descriptionForeground);
            margin-top: 2px;
        }
        
        .requirement-children {
            background-color: var(--vscode-sideBar-background);
        }
        
        .requirement-child {
            padding: 8px 12px 8px 32px;
            border-bottom: 1px solid var(--vscode-panel-border);
            cursor: pointer;
            display: flex;
            align-items: center;
        }
        
        .requirement-child:last-child {
            border-bottom: none;
        }
        
        .requirement-child:hover {
            background-color: var(--vscode-list-hoverBackground);
        }
        
        .requirement-child-info {
            flex: 1;
        }
        
        .requirement-child-title {
            font-size: 0.9em;
            color: var(--vscode-foreground);
            line-height: 1.4;
        }
        
        .requirement-child-id {
            font-size: 0.8em;
            color: var(--vscode-descriptionForeground);
            margin-top: 2px;
        }
        
        .requirement-ac-badge {
            background-color: var(--vscode-badge-background);
            color: var(--vscode-badge-foreground);
            padding: 2px 6px;
            border-radius: 10px;
            font-size: 0.75em;
            margin-left: 8px;
        }
        
        .module-group {
            margin-bottom: 20px;
            border: 1px solid var(--vscode-panel-border);
            border-radius: 8px;
            overflow: hidden;
        }
        
        .module-header {
            background-color: var(--vscode-list-hoverBackground);
            padding: 12px 16px;
            border-bottom: 1px solid var(--vscode-panel-border);
            display: flex;
            justify-content: space-between;
            align-items: center;
        }
        
        .module-header h4 {
            margin: 0;
            font-size: 1.1em;
            color: var(--vscode-foreground);
            font-weight: 600;
        }
        
        .module-count {
            background-color: var(--vscode-badge-background);
            color: var(--vscode-badge-foreground);
            padding: 4px 8px;
            border-radius: 12px;
            font-size: 0.8em;
            font-weight: 500;
        }
        @media (max-width: 768px) {
            .charts-container {
                grid-template-columns: 1fr;
            }
            .stats-grid {
                grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
            }
        }
    </style>
</head>
<body>
    <div class="header">
        <h1>Project Status Dashboard</h1>
        <button class="refresh-btn" onclick="refreshData()">🔄 Refresh</button>
    </div>

    ${!projectStatus.hasValidData ? `
        <div class="info-message">
            <div class="info-icon">ℹ️</div>
            <div class="info-text">${projectStatus.errorMessage || 'No project data found'}</div>
        </div>
    ` : ''}

    <div class="stats-grid">
        <div class="stat-card">
            <div class="stat-number">${projectStatus.modules.length}</div>
            <div class="stat-label">Modules</div>
        </div>
        <div class="stat-card">
            <div class="stat-number">${projectStatus.totalRequirements}</div>
            <div class="stat-label">Total Requirements</div>
        </div>
        <div class="stat-card">
            <div class="stat-number">${projectStatus.totalAcceptanceCriteria}</div>
            <div class="stat-label">Total Acceptance Criteria</div>
        </div>
        <div class="stat-card">
            <div class="stat-number">${projectStatus.totalTasks}</div>
            <div class="stat-label">Total Tasks</div>
        </div>
        <div class="stat-card">
            <div class="stat-number">${projectStatus.completionPercentage}%</div>
            <div class="stat-label">Task Completion</div>
        </div>
        <div class="stat-card">
            <div class="stat-number">${projectStatus.overallRequirementsCoverage.coveragePercentage}%</div>
            <div class="stat-label">Requirements Coverage</div>
        </div>
    </div>

    <!-- Module Details Section -->
    <div class="chart-container">
        <div class="chart-title">📁 Module Overview</div>
        <table class="modules-table">
            <thead>
                <tr>
                    <th>Module</th>
                    <th>Phase & Status</th>
                    <th>Requirements</th>
                    <th>Acceptance Criteria</th>
                    <th>Coverage</th>
                    <th>Tasks</th>
                    <th>Task Progress</th>
                    <th>Completion</th>
                </tr>
            </thead>
            <tbody>
                ${moduleProgress.map(module => `
                    <tr>
                        <td>
                            <span class="module-link" onclick="openModule('${module.moduleName}')">
                                ${module.moduleName}
                            </span>
                        </td>
                        <td>
                            <div class="module-phase">
                                <span class="phase-badge phase-${module.phase}">${this._getPhaseDisplayName(module.phase)}</span>
                                <div class="phase-status">${this._getPhaseStatus(module)}</div>
                            </div>
                        </td>
                        <td>${module.requirements}</td>
                        <td>${module.acceptanceCriteria || 0}</td>
                        <td>
                            <div class="coverage-info">
                                <div class="coverage-percentage">${module.requirementsCoverage.coveragePercentage}%</div>
                                <div class="coverage-bar">
                                    <div class="coverage-fill" style="width: ${module.requirementsCoverage.coveragePercentage}%; background-color: ${this._getCoverageColor(module.requirementsCoverage.coveragePercentage)}"></div>
                                </div>
                            </div>
                        </td>
                        <td>${module.totalTasks}</td>
                        <td>
                            <div class="progress-bar">
                                <div class="progress-fill" style="width: ${module.completionPercentage}%; background-color: ${this._getProgressColor(module.completionPercentage)}"></div>
                            </div>
                        </td>
                        <td>${module.completionPercentage}%</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    </div>

    <!-- Enhanced Charts Section -->
    <div class="charts-container">
        <div class="chart-container">
            <div class="chart-title">📊 Task Status Distribution</div>
            <div class="chart-wrapper">
                <canvas id="taskStatusChart"></canvas>
            </div>
        </div>
        <div class="chart-container">
            <div class="chart-title">📈 Module Progress</div>
            <div class="chart-wrapper">
                <canvas id="moduleProgressChart"></canvas>
            </div>
        </div>
    </div>
    
    <!-- Additional Analytics Charts -->
    <div class="charts-container">
        <div class="chart-container">
            <div class="chart-title">🎯 Requirements Coverage by Module</div>
            <div class="chart-wrapper">
                <canvas id="requirementsCoverageChart"></canvas>
            </div>
        </div>
        <div class="chart-container">
            <div class="chart-title">🔄 Project Phase Distribution</div>
            <div class="chart-wrapper">
                <canvas id="phaseDistributionChart"></canvas>
            </div>
        </div>
    </div>
    
    <!-- Progress Trends Chart -->
    <div class="chart-container full-width">
        <div class="chart-title">📊 Module Completion vs Requirements Coverage</div>
        <div class="chart-wrapper">
            <canvas id="completionVsCoverageChart"></canvas>
        </div>
    </div>
    
    <!-- Task Distribution by Module Chart -->
    <div class="chart-container full-width">
        <div class="chart-title">📋 Task Distribution by Module</div>
        <div class="chart-wrapper">
            <canvas id="taskDistributionChart"></canvas>
        </div>
    </div>

    <!-- Requirements Coverage Details -->
    ${projectStatus.overallRequirementsCoverage.uncoveredRequirements.length > 0 ? `
        <div class="chart-container">
            <div class="chart-title">⚠️ Uncovered Requirements (${projectStatus.overallRequirementsCoverage.uncoveredRequirements.length})</div>
            <div class="uncovered-requirements">
                ${this._renderUncoveredRequirements(projectStatus.overallRequirementsCoverage.uncoveredRequirements)}
            </div>
        </div>
    ` : ''}

    <div class="last-updated">
        Last updated: ${new Date(projectStatus.lastUpdated).toLocaleString()}
    </div>

    <script>
        const vscode = acquireVsCodeApi();

        function refreshData() {
            vscode.postMessage({ command: 'refresh' });
        }

        function openModule(moduleName) {
            // Find the module and open its requirements or tasks file
            const modules = ${JSON.stringify(projectStatus.modules)};
            const module = modules.find(m => m.name === moduleName);
            if (module && module.requirementsFile) {
                vscode.postMessage({ 
                    command: 'openFile', 
                    filePath: module.requirementsFile 
                });
            }
        }

        function openRequirement(filePath, requirementId) {
            vscode.postMessage({ 
                command: 'openFileAtRequirement', 
                filePath: filePath,
                requirementId: requirementId
            });
        }

        function toggleRequirementGroup(groupId) {
            const group = document.getElementById(groupId);
            const toggle = document.getElementById('toggle-' + groupId);
            if (group && toggle) {
                const isExpanded = group.style.display !== 'none';
                group.style.display = isExpanded ? 'none' : 'block';
                toggle.textContent = isExpanded ? '▶' : '▼';
            }
        }

        // Initialize charts when everything is ready
         function initializeCharts() {
             // Enhanced Task Status Chart with better styling
             const taskStatusCanvas = document.getElementById('taskStatusChart');
             if (taskStatusCanvas && typeof Chart !== 'undefined') {
                 const taskStatusCtx = taskStatusCanvas.getContext('2d');
                 const taskData = [${taskStatusData.completed}, ${taskStatusData.inProgress}, ${taskStatusData.pending}];
                 const hasData = taskData.some(value => value > 0);
                 
                 if (hasData) {
                     new Chart(taskStatusCtx, {
                         type: 'doughnut',
                         data: {
                             labels: ['Completed', 'In Progress', 'Pending'],
                             datasets: [{
                                 data: taskData,
                                 backgroundColor: [
                                     'rgba(76, 175, 80, 0.8)',   // Green
                                     'rgba(255, 152, 0, 0.8)',   // Orange
                                     'rgba(158, 158, 158, 0.8)'  // Grey
                                 ],
                                 borderColor: [
                                     'rgba(76, 175, 80, 1)',
                                     'rgba(255, 152, 0, 1)',
                                     'rgba(158, 158, 158, 1)'
                                 ],
                                 borderWidth: 2,
                                 hoverOffset: 4
                             }]
                         },
                         options: {
                             responsive: true,
                             maintainAspectRatio: false,
                             plugins: {
                                 legend: {
                                     position: 'bottom',
                                     labels: {
                                         color: '#cccccc',
                                         font: {
                                             size: 12
                                         },
                                         padding: 20
                                     }
                                 },
                                 tooltip: {
                                     callbacks: {
                                         label: function(context) {
                                             const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                             const percentage = ((context.parsed / total) * 100).toFixed(1);
                                             return context.label + ': ' + context.parsed + ' (' + percentage + '%)';
                                         }
                                     }
                                 }
                             },
                             cutout: '60%'
                         }
                     });
                 } else {
                     // Show "No data" message
                     taskStatusCtx.fillStyle = '#cccccc';
                     taskStatusCtx.font = '16px Arial';
                     taskStatusCtx.textAlign = 'center';
                     taskStatusCtx.fillText('No tasks found', taskStatusCanvas.width / 2, taskStatusCanvas.height / 2);
                 }
             }

            // Helper function to truncate long labels
            function truncateLabel(label, maxLength = 15) {
                return label.length > maxLength ? label.substring(0, maxLength) + '...' : label;
            }

            // Enhanced Module Progress Chart
             const moduleProgressCanvas = document.getElementById('moduleProgressChart');
             if (moduleProgressCanvas && typeof Chart !== 'undefined') {
                 const moduleProgressCtx = moduleProgressCanvas.getContext('2d');
                 const moduleLabels = ${JSON.stringify(moduleProgress.map(m => m.moduleName))};
                 const moduleData = ${JSON.stringify(moduleProgress.map(m => m.completionPercentage))};
                 const truncatedLabels = moduleLabels.map(label => truncateLabel(label));
                 
                 if (moduleLabels.length > 0) {
                     new Chart(moduleProgressCtx, {
                         type: 'bar',
                         data: {
                             labels: truncatedLabels,
                             datasets: [{
                                 label: 'Completion %',
                                 data: moduleData,
                                 backgroundColor: moduleData.map(progress => {
                                     if (progress >= 90) return 'rgba(76, 175, 80, 0.8)';
                                     if (progress >= 70) return 'rgba(139, 195, 74, 0.8)';
                                     if (progress >= 50) return 'rgba(255, 193, 7, 0.8)';
                                     if (progress >= 30) return 'rgba(255, 152, 0, 0.8)';
                                     return 'rgba(244, 67, 54, 0.8)';
                                 }),
                                 borderColor: moduleData.map(progress => {
                                     if (progress >= 90) return 'rgba(76, 175, 80, 1)';
                                     if (progress >= 70) return 'rgba(139, 195, 74, 1)';
                                     if (progress >= 50) return 'rgba(255, 193, 7, 1)';
                                     if (progress >= 30) return 'rgba(255, 152, 0, 1)';
                                     return 'rgba(244, 67, 54, 1)';
                                 }),
                                 borderWidth: 2,
                                 borderRadius: 4,
                                 borderSkipped: false
                             }]
                         },
                         options: {
                             responsive: true,
                             maintainAspectRatio: false,
                             indexAxis: 'y',
                             scales: {
                                 x: {
                                     beginAtZero: true,
                                     max: 100,
                                     ticks: {
                                         color: '#cccccc',
                                         callback: function(value) {
                                             return value + '%';
                                         }
                                     },
                                     grid: {
                                         color: '#444444'
                                     }
                                 },
                                 y: {
                                     ticks: {
                                         color: '#cccccc',
                                         maxTicksLimit: 5
                                     },
                                     grid: {
                                         color: '#444444'
                                     }
                                 }
                             },
                             plugins: {
                                 legend: {
                                     labels: {
                                         color: '#cccccc'
                                     }
                                 },
                                 tooltip: {
                                     callbacks: {
                                         title: function(context) {
                                             return moduleLabels[context[0].dataIndex];
                                         },
                                         label: function(context) {
                                             return context.dataset.label + ': ' + context.parsed.x + '%';
                                         }
                                     }
                                 }
                             }
                         }
                     });
                 } else {
                     // Show "No data" message
                     moduleProgressCtx.fillStyle = '#cccccc';
                     moduleProgressCtx.font = '16px Arial';
                     moduleProgressCtx.textAlign = 'center';
                     moduleProgressCtx.fillText('No modules found', moduleProgressCanvas.width / 2, moduleProgressCanvas.height / 2);
                 }
             }

             // Requirements Coverage Chart
              const requirementsCoverageCanvas = document.getElementById('requirementsCoverageChart');
              if (requirementsCoverageCanvas && typeof Chart !== 'undefined') {
                  const requirementsCoverageCtx = requirementsCoverageCanvas.getContext('2d');
                  const coverageLabels = ${JSON.stringify(moduleProgress.map((m: any) => m.moduleName))};
                  const coverageData = ${JSON.stringify(moduleProgress.map((m: any) => m.requirementsCoverage?.coveragePercentage || 0))};
                  const truncatedCoverageLabels = coverageLabels.map(label => truncateLabel(label, 15));
                 
                 if (coverageLabels.length > 0) {
                     new Chart(requirementsCoverageCtx, {
                         type: 'bar',
                         data: {
                             labels: truncatedCoverageLabels,
                             datasets: [{
                                 label: 'Coverage %',
                                 data: coverageData,
                                 backgroundColor: coverageData.map(coverage => {
                                     if (coverage >= 90) return 'rgba(76, 175, 80, 0.8)';
                                     if (coverage >= 70) return 'rgba(139, 195, 74, 0.8)';
                                     if (coverage >= 50) return 'rgba(255, 193, 7, 0.8)';
                                     if (coverage >= 30) return 'rgba(255, 152, 0, 0.8)';
                                     return 'rgba(244, 67, 54, 0.8)';
                                 }),
                                 borderColor: coverageData.map(coverage => {
                                     if (coverage >= 90) return 'rgba(76, 175, 80, 1)';
                                     if (coverage >= 70) return 'rgba(139, 195, 74, 1)';
                                     if (coverage >= 50) return 'rgba(255, 193, 7, 1)';
                                     if (coverage >= 30) return 'rgba(255, 152, 0, 1)';
                                     return 'rgba(244, 67, 54, 1)';
                                 }),
                                 borderWidth: 2,
                                 borderRadius: 4,
                                 borderSkipped: false
                             }]
                         },
                         options: {
                             responsive: true,
                             maintainAspectRatio: false,
                             scales: {
                                 y: {
                                     beginAtZero: true,
                                     max: 100,
                                     ticks: {
                                         color: '#cccccc',
                                         callback: function(value) {
                                             return value + '%';
                                         }
                                     },
                                     grid: {
                                         color: '#444444'
                                     }
                                 },
                                 x: {
                                     ticks: {
                                         color: '#cccccc',
                                         maxRotation: 45
                                     },
                                     grid: {
                                         color: '#444444'
                                     }
                                 }
                             },
                             plugins: {
                                 legend: {
                                     labels: {
                                         color: '#cccccc'
                                     }
                                 },
                                 tooltip: {
                                     callbacks: {
                                         title: function(context) {
                                             return coverageLabels[context[0].dataIndex];
                                         },
                                         label: function(context) {
                                             return context.dataset.label + ': ' + context.parsed.y + '%';
                                         }
                                     }
                                 }
                             }
                         }
                     });
                 } else {
                     requirementsCoverageCtx.fillStyle = '#cccccc';
                     requirementsCoverageCtx.font = '16px Arial';
                     requirementsCoverageCtx.textAlign = 'center';
                     requirementsCoverageCtx.fillText('No coverage data', requirementsCoverageCanvas.width / 2, requirementsCoverageCanvas.height / 2);
                 }
             }

             // Phase Distribution Chart
              const phaseDistributionCanvas = document.getElementById('phaseDistributionChart');
              if (phaseDistributionCanvas && typeof Chart !== 'undefined') {
                  const phaseDistributionCtx = phaseDistributionCanvas.getContext('2d');
                  const phaseData = ${JSON.stringify(moduleProgress.reduce((acc: any, module: any) => {
                      const phase = module.phase;
                      acc[phase] = (acc[phase] || 0) + 1;
                      return acc;
                  }, {}))};
                 
                 const phaseLabels = Object.keys(phaseData);
                 const phaseCounts = Object.values(phaseData);
                 
                 if (phaseLabels.length > 0) {
                     new Chart(phaseDistributionCtx, {
                         type: 'doughnut',
                         data: {
                             labels: phaseLabels.map(phase => {
                                 switch(phase) {
                                     case 'requirements': return 'Requirements';
                                     case 'design': return 'Design';
                                     case 'tasks': return 'Tasks';
                                     default: return phase;
                                 }
                             }),
                             datasets: [{
                                 data: phaseCounts,
                                 backgroundColor: [
                                     'rgba(255, 152, 0, 0.8)',   // Orange for Requirements
                                     'rgba(33, 150, 243, 0.8)',  // Blue for Design
                                     'rgba(76, 175, 80, 0.8)',   // Green for Tasks
                                     'rgba(156, 39, 176, 0.8)'   // Purple for others
                                 ],
                                 borderColor: [
                                     'rgba(255, 152, 0, 1)',
                                     'rgba(33, 150, 243, 1)',
                                     'rgba(76, 175, 80, 1)',
                                     'rgba(156, 39, 176, 1)'
                                 ],
                                 borderWidth: 2,
                                 hoverOffset: 4
                             }]
                         },
                         options: {
                             responsive: true,
                             maintainAspectRatio: false,
                             plugins: {
                                 legend: {
                                     position: 'bottom',
                                     labels: {
                                         color: '#cccccc',
                                         font: {
                                             size: 12
                                         },
                                         padding: 20
                                     }
                                 },
                                 tooltip: {
                                     callbacks: {
                                         label: function(context) {
                                             const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                             const percentage = ((context.parsed / total) * 100).toFixed(1);
                                             return context.label + ': ' + context.parsed + ' modules (' + percentage + '%)';
                                         }
                                     }
                                 }
                             },
                             cutout: '50%'
                         }
                     });
                 } else {
                     phaseDistributionCtx.fillStyle = '#cccccc';
                     phaseDistributionCtx.font = '16px Arial';
                     phaseDistributionCtx.textAlign = 'center';
                     phaseDistributionCtx.fillText('No phase data', phaseDistributionCanvas.width / 2, phaseDistributionCanvas.height / 2);
                 }
             }

             // Completion vs Coverage Scatter Chart
              const completionVsCoverageCanvas = document.getElementById('completionVsCoverageChart');
              if (completionVsCoverageCanvas && typeof Chart !== 'undefined') {
                  const completionVsCoverageCtx = completionVsCoverageCanvas.getContext('2d');
                  const scatterData = ${JSON.stringify(moduleProgress.map((module: any) => ({
                        x: module.requirementsCoverage?.coveragePercentage || 0,
                        y: module.completionPercentage,
                      label: module.moduleName
                  })))};
                 
                 if (scatterData.length > 0) {
                     new Chart(completionVsCoverageCtx, {
                         type: 'scatter',
                         data: {
                             datasets: [{
                                 label: 'Modules',
                                 data: scatterData,
                                 backgroundColor: 'rgba(33, 150, 243, 0.6)',
                                 borderColor: 'rgba(33, 150, 243, 1)',
                                 borderWidth: 2,
                                 pointRadius: 8,
                                 pointHoverRadius: 10
                             }]
                         },
                         options: {
                             responsive: true,
                             maintainAspectRatio: false,
                             scales: {
                                 x: {
                                     type: 'linear',
                                     position: 'bottom',
                                     title: {
                                         display: true,
                                         text: 'Requirements Coverage (%)',
                                         color: '#cccccc'
                                     },
                                     min: 0,
                                     max: 100,
                                     ticks: {
                                         color: '#cccccc'
                                     },
                                     grid: {
                                         color: '#444444'
                                     }
                                 },
                                 y: {
                                     title: {
                                         display: true,
                                         text: 'Task Completion (%)',
                                         color: '#cccccc'
                                     },
                                     min: 0,
                                     max: 100,
                                     ticks: {
                                         color: '#cccccc'
                                     },
                                     grid: {
                                         color: '#444444'
                                     }
                                 }
                             },
                             plugins: {
                                 legend: {
                                     labels: {
                                         color: '#cccccc'
                                     }
                                 },
                                 tooltip: {
                                     callbacks: {
                                         title: function(context) {
                                             return context[0].raw.label;
                                         },
                                         label: function(context) {
                                             return [
                                                 'Coverage: ' + context.parsed.x + '%',
                                                 'Completion: ' + context.parsed.y + '%'
                                             ];
                                         }
                                     }
                                 }
                             }
                         }
                     });
                 } else {
                     completionVsCoverageCtx.fillStyle = '#cccccc';
                     completionVsCoverageCtx.font = '16px Arial';
                     completionVsCoverageCtx.textAlign = 'center';
                     completionVsCoverageCtx.fillText('No correlation data', completionVsCoverageCanvas.width / 2, completionVsCoverageCanvas.height / 2);
                 }
             }

             // Task Distribution by Module Chart
             const taskDistributionCanvas = document.getElementById('taskDistributionChart');
             if (taskDistributionCanvas && typeof Chart !== 'undefined') {
                 const taskDistributionCtx = taskDistributionCanvas.getContext('2d');
                 const moduleNames = ${JSON.stringify(moduleProgress.map((m: any) => m.moduleName))};
                 const completedTasks = ${JSON.stringify(moduleProgress.map((m: any) => m.completedTasks))};
                 const inProgressTasks = ${JSON.stringify(moduleProgress.map((m: any) => m.inProgressTasks))};
                 const pendingTasks = ${JSON.stringify(moduleProgress.map((m: any) => m.pendingTasks))};
                 const truncatedModuleNames = moduleNames.map(name => truncateLabel(name, 12));
                 
                 if (moduleNames.length > 0) {
                     new Chart(taskDistributionCtx, {
                         type: 'bar',
                         data: {
                             labels: truncatedModuleNames,
                             datasets: [{
                                 label: 'Completed',
                                 data: completedTasks,
                                 backgroundColor: 'rgba(76, 175, 80, 0.8)',
                                 borderColor: 'rgba(76, 175, 80, 1)',
                                 borderWidth: 1
                             }, {
                                 label: 'In Progress',
                                 data: inProgressTasks,
                                 backgroundColor: 'rgba(255, 152, 0, 0.8)',
                                 borderColor: 'rgba(255, 152, 0, 1)',
                                 borderWidth: 1
                             }, {
                                 label: 'Pending',
                                 data: pendingTasks,
                                 backgroundColor: 'rgba(158, 158, 158, 0.8)',
                                 borderColor: 'rgba(158, 158, 158, 1)',
                                 borderWidth: 1
                             }]
                         },
                         options: {
                             responsive: true,
                             maintainAspectRatio: false,
                             scales: {
                                 x: {
                                     stacked: true,
                                     ticks: {
                                         color: '#cccccc',
                                         maxRotation: 45
                                     },
                                     grid: {
                                         color: '#444444'
                                     }
                                 },
                                 y: {
                                     stacked: true,
                                     beginAtZero: true,
                                     ticks: {
                                         color: '#cccccc'
                                     },
                                     grid: {
                                         color: '#444444'
                                     }
                                 }
                             },
                             plugins: {
                                 legend: {
                                     labels: {
                                         color: '#cccccc'
                                     }
                                 },
                                 tooltip: {
                                     callbacks: {
                                         title: function(context) {
                                             return moduleNames[context[0].dataIndex];
                                         },
                                         label: function(context) {
                                             return context.dataset.label + ': ' + context.parsed.y + ' tasks';
                                         }
                                     }
                                 }
                             }
                         }
                     });
                 } else {
                     taskDistributionCtx.fillStyle = '#cccccc';
                     taskDistributionCtx.font = '16px Arial';
                     taskDistributionCtx.textAlign = 'center';
                     taskDistributionCtx.fillText('No task data', taskDistributionCanvas.width / 2, taskDistributionCanvas.height / 2);
                 }
             }
         }
         
         // Wait for Chart.js to load and DOM to be ready
         if (typeof Chart !== 'undefined') {
             initializeCharts();
         } else {
             window.addEventListener('load', initializeCharts);
         }
    </script>
</body>
</html>`;
    }

    private _getErrorHtml(error: string): string {
        return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Project Status Dashboard - Error</title>
    <style>
        body {
            font-family: var(--vscode-font-family);
            color: var(--vscode-foreground);
            background-color: var(--vscode-editor-background);
            margin: 0;
            padding: 20px;
            text-align: center;
        }
        .error-container {
            background-color: var(--vscode-inputValidation-errorBackground);
            border: 1px solid var(--vscode-inputValidation-errorBorder);
            border-radius: 8px;
            padding: 20px;
            margin: 50px auto;
            max-width: 600px;
        }
        .error-title {
            font-size: 1.5em;
            font-weight: bold;
            margin-bottom: 10px;
        }
        .error-message {
            margin-bottom: 20px;
        }
        .retry-btn {
            background-color: var(--vscode-button-background);
            color: var(--vscode-button-foreground);
            border: none;
            padding: 10px 20px;
            border-radius: 4px;
            cursor: pointer;
        }
    </style>
</head>
<body>
    <div class="error-container">
        <div class="error-title">❌ Error Loading Project Status</div>
        <div class="error-message">${error}</div>
        <button class="retry-btn" onclick="location.reload()">🔄 Retry</button>
    </div>
</body>
</html>`;
    }

    private _calculateModuleProgress(projectStatus: ProjectStatus): ModuleProgress[] {
        return projectStatus.modules.map(module => {
            const taskCounts = this._countModuleTasks(module.tasks);
            const completionPercentage = taskCounts.total > 0 
                ? Math.round((taskCounts.completed / taskCounts.total) * 100) 
                : 0;

            // Count main requirements vs acceptance criteria separately
            const mainRequirements = module.requirements.filter(req => !req.isAcceptanceCriteria);
            const acceptanceCriteria = module.requirements.filter(req => req.isAcceptanceCriteria);
            
            return {
                moduleName: module.name,
                totalTasks: taskCounts.total,
                completedTasks: taskCounts.completed,
                inProgressTasks: taskCounts.inProgress,
                pendingTasks: taskCounts.pending,
                completionPercentage,
                requirements: mainRequirements.length,
                acceptanceCriteria: acceptanceCriteria.length,
                phase: module.phase,
                requirementsCoverage: module.requirementsCoverage
            };
        });
    }

    private _countModuleTasks(tasks: any[]): {
        total: number;
        completed: number;
        inProgress: number;
        pending: number;
    } {
        let total = 0;
        let completed = 0;
        let inProgress = 0;
        let pending = 0;

        const countTask = (task: any) => {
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
                for (const subtask of task.subtasks) {
                    const subtaskCounts = this._countModuleTasks([subtask]);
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

    private _getTaskStatusData(projectStatus: ProjectStatus): {
        completed: number;
        inProgress: number;
        pending: number;
    } {
        return {
            completed: projectStatus.completedTasks,
            inProgress: projectStatus.inProgressTasks,
            pending: projectStatus.pendingTasks
        };
    }

    private _getProgressColor(percentage: number): string {
        if (percentage >= 80) return '#4CAF50'; // Green
        if (percentage >= 60) return '#8BC34A'; // Light Green
        if (percentage >= 40) return '#FF9800'; // Orange
        if (percentage >= 20) return '#FF5722'; // Deep Orange
        return '#F44336'; // Red
    }

    private _getPhaseDisplayName(phase: ProjectPhase): string {
        switch (phase) {
            case ProjectPhase.REQUIREMENTS:
                return 'Requirements';
            case ProjectPhase.DESIGN:
                return 'Design';
            case ProjectPhase.TASKS:
                return 'Tasks';
            default:
                return 'Unknown';
        }
    }

    private _getPhaseStatus(module: ModuleProgress): string {
        const { completionPercentage, requirementsCoverage } = module;
        
        switch (module.phase) {
            case ProjectPhase.REQUIREMENTS:
                if (requirementsCoverage.coveragePercentage === 0) {
                    return 'Not Started';
                } else if (requirementsCoverage.coveragePercentage < 100) {
                    return 'In Progress';
                } else {
                    return 'Complete';
                }
            case ProjectPhase.DESIGN:
                return 'Design Phase';
            case ProjectPhase.TASKS:
                if (completionPercentage === 0) {
                    return 'Not Started';
                } else if (completionPercentage < 100) {
                    return `${completionPercentage}% Complete`;
                } else {
                    return 'Complete';
                }
            default:
                return 'Unknown Status';
        }
    }

    private _getCoverageColor(percentage: number): string {
        if (percentage >= 90) return '#4CAF50'; // Green
        if (percentage >= 70) return '#8BC34A'; // Light Green
        if (percentage >= 50) return '#FF9800'; // Orange
        if (percentage >= 30) return '#FF5722'; // Deep Orange
        return '#F44336'; // Red
    }

    private _createEmptyProjectStatus(errorMessage: string): ProjectStatus {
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

    private _renderUncoveredRequirements(uncoveredRequirements: string[]): string {
        // Parse JSON strings and handle potential parsing errors
        const parsedRequirements: any[] = [];
        
        uncoveredRequirements.forEach(reqStr => {
            try {
                const req = JSON.parse(reqStr);
                // Ensure required properties exist
                if (req && typeof req === 'object') {
                    parsedRequirements.push({
                        id: req.id || 'Unknown',
                        title: req.title || req.id || 'Unknown Requirement',
                        filePath: req.filePath || '',
                        parentId: req.parentId || null,
                        parentTitle: req.parentTitle || null,
                        acNumber: req.acNumber || null,
                        isAcceptanceCriteria: req.isAcceptanceCriteria || false,
                        moduleName: req.moduleName || 'Unknown Module'
                    });
                }
            } catch (error) {
                console.warn('Failed to parse uncovered requirement:', reqStr, error);
                // Fallback: treat as simple string
                parsedRequirements.push({
                    id: reqStr,
                    title: reqStr,
                    filePath: '',
                    parentId: null,
                    parentTitle: null,
                    acNumber: null,
                    isAcceptanceCriteria: false,
                    moduleName: 'Unknown Module'
                });
            }
        });
        
        // Group requirements by module first, then by parent
        const moduleGroups = new Map<string, any[]>();
        
        parsedRequirements.forEach(req => {
            const moduleName = req.moduleName || 'Unknown Module';
            if (!moduleGroups.has(moduleName)) {
                moduleGroups.set(moduleName, []);
            }
            moduleGroups.get(moduleName)!.push(req);
        });
        
        // Group requirements by parent within each module
        const groupedRequirements = new Map<string, any[]>();
        const standaloneRequirements: any[] = [];
        
        parsedRequirements.forEach(req => {
            if (req.parentId) {
                const groupKey = `${req.moduleName}-${req.parentId}`;
                if (!groupedRequirements.has(groupKey)) {
                    groupedRequirements.set(groupKey, []);
                }
                groupedRequirements.get(groupKey)!.push(req);
            } else {
                standaloneRequirements.push(req);
            }
        });
        
        let html = '';
        
        // Render by module groups
        moduleGroups.forEach((moduleReqs, moduleName) => {
            html += `
                <div class="module-group">
                    <div class="module-header">
                        <h4>${this._escapeHtml(moduleName)}</h4>
                        <span class="module-count">${moduleReqs.length} uncovered</span>
                    </div>
            `;
            
            // Group requirements within this module by parent
            const moduleGroupedReqs = new Map<string, any[]>();
            const moduleStandaloneReqs: any[] = [];
            
            moduleReqs.forEach(req => {
                if (req.parentId) {
                    if (!moduleGroupedReqs.has(req.parentId)) {
                        moduleGroupedReqs.set(req.parentId, []);
                    }
                    moduleGroupedReqs.get(req.parentId)!.push(req);
                } else {
                    moduleStandaloneReqs.push(req);
                }
            });
            
            // Render grouped requirements within this module
            moduleGroupedReqs.forEach((children, parentId) => {
                const parentTitle = children[0]?.parentTitle || parentId;
                const parent = moduleReqs.find(req => req.id === parentId) ||
                              { id: parentId, title: parentTitle, filePath: '' };
                
                const groupId = `group-${moduleName.replace(/[^a-zA-Z0-9]/g, '_')}-${parentId.replace(/[^a-zA-Z0-9]/g, '_')}`;
                
                html += `
                    <div class="requirement-group">
                        <div class="requirement-parent" onclick="toggleRequirementGroup('${groupId}')">
                            <span class="requirement-toggle" id="toggle-${groupId}">▼</span>
                            <div class="requirement-parent-info">
                                <div class="requirement-parent-title">${this._escapeHtml(parent.title || parent.id)}</div>
                                <div class="requirement-parent-id">Requirement ${parent.id}</div>
                            </div>
                            <span class="requirement-ac-badge">${children.length} AC${children.length !== 1 ? 's' : ''}</span>
                        </div>
                        <div class="requirement-children" id="${groupId}">
                            ${children.map(child => `
                                <div class="requirement-child" onclick="openRequirement('${child.filePath}', '${child.id}')">
                                    <div class="requirement-child-info">
                                        <div class="requirement-child-title">AC ${child.acNumber}: ${this._escapeHtml(child.title || child.id)}</div>
                                        <div class="requirement-child-id">${child.id}</div>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                `;
            });
            
            // Render standalone requirements within this module
            moduleStandaloneReqs.forEach(req => {
                if (!moduleGroupedReqs.has(req.id)) {
                    html += `
                        <div class="uncovered-item" onclick="openRequirement('${req.filePath}', '${req.id}')">
                            <div><strong>${this._escapeHtml(req.title || req.id)}</strong></div>
                            <div style="font-size: 0.8em; color: var(--vscode-descriptionForeground); margin-top: 4px;">
                                ${req.id}
                            </div>
                        </div>
                    `;
                }
            });
            
            html += `</div>`; // Close module-group
        });
        
        return html;
    }
    
    private _escapeHtml(text: string | undefined | null): string {
        if (!text) {
            return '';
        }
        return text
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    private async _openFileAtRequirement(filePath: string, requirementId: string): Promise<void> {
        try {
            const uri = vscode.Uri.file(filePath);
            const document = await vscode.workspace.openTextDocument(uri);
            
            // Search for the requirement in the document
            const text = document.getText();
            const lines = text.split('\n');
            
            let targetLine = -1;
            
            // Look for the requirement ID in various formats
            const searchPatterns = [
                new RegExp(`^\\s*${requirementId.replace(/\./g, '\\.')}\\s*:`, 'i'), // "6.9:" format
                new RegExp(`^\\s*${requirementId.replace(/\./g, '\\.')}\\s+`, 'i'), // "6.9 " format
                new RegExp(`\\b${requirementId.replace(/\./g, '\\.')}\\b`, 'i'), // anywhere in line
            ];
            
            for (let i = 0; i < lines.length; i++) {
                const line = lines[i];
                for (const pattern of searchPatterns) {
                    if (pattern.test(line)) {
                        targetLine = i;
                        break;
                    }
                }
                if (targetLine !== -1) break;
            }
            
            const options: vscode.TextDocumentShowOptions = {};
            if (targetLine !== -1) {
                // Position cursor at the found line
                options.selection = new vscode.Range(
                    targetLine, 0,
                    targetLine, lines[targetLine].length
                );
            }
            
            await vscode.window.showTextDocument(document, options);
            
            if (targetLine === -1) {
                vscode.window.showWarningMessage(`Could not find requirement ${requirementId} in ${filePath}`);
            }
        } catch (error) {
            console.error('Error opening file at requirement:', error);
            vscode.window.showErrorMessage(`Failed to open file: ${error}`);
        }
    }

    public dispose() {
        DashboardPanel.currentPanel = undefined;

        // Clean up our resources
        this._panel.dispose();

        while (this._disposables.length) {
            const x = this._disposables.pop();
            if (x) {
                x.dispose();
            }
        }
    }
}