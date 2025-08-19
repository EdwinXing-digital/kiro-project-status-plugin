# Project Status Tracker - VSCode Extension

A VSCode extension that tracks project status by analyzing `requirements.md` and `tasks.md` files in your project's spec folders.

## Features

- **Automatic Project Analysis**: Scans `.kiro/specs/` folder for requirements and tasks
- **Real-time Status Tracking**: Monitors file changes and updates status automatically
- **Interactive Dashboard**: Beautiful charts and tables showing project progress
- **Task Status Recognition**: Supports `[x]` (completed), `[-]` (in progress), `[ ]` (pending)
- **Requirements Linking**: Tasks can reference requirements using `_Requirements: 1.4_` format
- **Performance Optimized**: Uses JSON caching with file change detection
- **Tree View**: Sidebar view showing project overview and module details

## How to Install the VSCode Extension Locally

### Prerequisites

- VSCode installed on your system
- Node.js (version 14 or higher)
- npm or yarn package manager

### Method 1: Development Mode (Recommended for Testing)

1. **Clone or download** this extension to your local machine
2. **Open the extension folder** in VSCode
3. **Install dependencies**:
   ```bash
   npm install
   ```
4. **Compile the extension**:
   ```bash
   npm run compile
   ```
5. **Launch Extension Development Host**:
   - Press `F5` or go to `Run > Start Debugging`
   - This opens a new VSCode window with the extension loaded
6. **Test the extension** in the new window by opening a project with the expected structure

### Method 2: Package and Install

1. **Install vsce** (Visual Studio Code Extension manager):
   ```bash
   npm install -g vsce
   ```
2. **Navigate to the extension folder** and install dependencies:
   ```bash
   cd path/to/vscode-extension
   npm install
   ```
3. **Compile the extension**:
   ```bash
   npm run compile
   ```
4. **Package the extension**:
   ```bash
   vsce package
   ```
   This creates a `.vsix` file
5. **Install the packaged extension**:
   - Open VSCode
   - Press `Ctrl+Shift+P` (or `Cmd+Shift+P` on Mac)
   - Type "Extensions: Install from VSIX"
   - Select the generated `.vsix` file

### Using the Extension

Once installed, you can use the extension by:

1. **Opening the Command Palette** (`Ctrl+Shift+P` or `Cmd+Shift+P`)
2. **Running commands**:
   - "Project Status: Show Dashboard" - Opens the main dashboard
   - "Project Status: Refresh" - Manually refreshes project analysis
3. **Using the sidebar**: Look for "Project Status" in the Explorer sidebar

### Development Workflow

If you're developing or modifying the extension:

1. Make your changes to the source code
2. Run `npm run compile` to compile TypeScript
3. Press `Ctrl+R` (or `Cmd+R`) in the Extension Development Host window to reload
4. Test your changes

### Troubleshooting Installation

- **Compilation errors**: Ensure you have the correct Node.js version and all dependencies installed
- **Extension not loading**: Check the VSCode Developer Console (`Help > Toggle Developer Tools`) for error messages
- **VSCE package errors**: Make sure all required fields are present in `package.json`

## Usage

### Project Structure

The extension expects your project to have the following structure:

```
your-project/
├── .kiro/
│   └── specs/
│       ├── module1/
│       │   ├── requirements.md
│       │   └── tasks.md
│       ├── module2/
│       │   ├── requirements.md
│       │   └── tasks.md
│       └── ...
```

### Requirements Format

Your `requirements.md` files should follow this format:

```markdown
# Requirements Document

## Requirements

### Requirement 1: Feature Name

**User Story:** As a user, I want to...

#### Acceptance Criteria

1. WHEN condition THEN result
2. WHEN another condition THEN another result
```

### Tasks Format

Your `tasks.md` files should follow this format:

```markdown
# Implementation Plan

- [ ] 1. Task title
  - Description of the task
  - _Requirements: 1.1, 1.2_

- [x] 2. Completed task
  - This task is done
  - _Requirements: 1.3_

- [-] 3. In progress task
  - Currently working on this
  - _Requirements: 1.4_
```

### Task Status Indicators

- `[ ]` - Pending task
- `[-]` - In progress task
- `[x]` - Completed task

### Commands

- **Show Project Status Dashboard**: Opens the main dashboard with charts and analytics
- **Refresh Project Status**: Manually refreshes the project analysis

### Views

- **Project Status Tree View**: Shows in the Explorer sidebar with project overview
- **Dashboard Panel**: Interactive webview with charts, tables, and detailed analytics

## Features in Detail

### Dashboard

The dashboard provides:

- **Overview Statistics**: Total requirements, tasks, completion percentage
- **Task Status Distribution**: Pie chart showing completed/in-progress/pending tasks
- **Module Progress**: Bar chart showing completion percentage per module
- **Detailed Module Table**: Clickable table with progress bars and module details

### Tree View

The sidebar tree view shows:

- Project summary statistics
- Expandable module list
- Task details with status indicators
- Click-to-open functionality for files

### Performance Features

- **Smart Caching**: Caches analysis results in JSON format
- **File Change Detection**: Uses MD5 hashing to detect file changes
- **Automatic Updates**: Watches for file changes and updates status
- **Debounced Analysis**: Prevents excessive re-analysis during rapid file changes

## Development

### Building the Extension

```bash
npm install
npm run compile
```

### Testing

1. Open this folder in VSCode
2. Press `F5` to launch Extension Development Host
3. Open a project with the expected structure
4. Use the commands and views to test functionality

### File Structure

```
src/
├── extension.ts              # Main extension entry point
├── types/
│   └── index.ts             # TypeScript interfaces and types
├── services/
│   ├── ProjectAnalyzer.ts   # Core analysis logic
│   ├── MarkdownParser.ts    # Markdown parsing utilities
│   ├── CacheManager.ts      # Caching and performance
│   └── FileWatcher.ts       # File change monitoring
├── providers/
│   └── ProjectStatusProvider.ts  # Tree view data provider
└── panels/
    └── DashboardPanel.ts    # Webview dashboard
```

## Configuration

The extension automatically detects the `.kiro/specs/` folder in your workspace. No additional configuration is required.

## Troubleshooting

### Extension Not Working

1. Ensure your project has the `.kiro/specs/` folder structure
2. Check that `requirements.md` and `tasks.md` files exist in module folders
3. Use "Refresh Project Status" command to manually trigger analysis
4. Check VSCode Developer Console for error messages

### Tasks Not Detected

1. Verify task format: `- [x] Task title`
2. Ensure proper indentation (2 spaces for subtasks)
3. Check that files are saved

### Requirements Not Linked

1. Use format: `_Requirements: 1.1, 1.2_` in task descriptions
2. Ensure requirement IDs match those in requirements.md

## Contributing

Contributions are welcome! Please ensure:

1. TypeScript code follows existing patterns
2. New features include appropriate error handling
3. Performance considerations are maintained
4. Documentation is updated

## License

MIT License - see LICENSE file for details.
