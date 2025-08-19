"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProjectPhase = exports.TaskStatus = void 0;
var TaskStatus;
(function (TaskStatus) {
    TaskStatus["PENDING"] = "pending";
    TaskStatus["IN_PROGRESS"] = "in_progress";
    TaskStatus["COMPLETED"] = "completed";
})(TaskStatus = exports.TaskStatus || (exports.TaskStatus = {}));
var ProjectPhase;
(function (ProjectPhase) {
    ProjectPhase["REQUIREMENTS"] = "requirements";
    ProjectPhase["DESIGN"] = "design";
    ProjectPhase["TASKS"] = "tasks";
})(ProjectPhase = exports.ProjectPhase || (exports.ProjectPhase = {}));
//# sourceMappingURL=index.js.map