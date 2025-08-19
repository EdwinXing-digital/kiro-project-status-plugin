"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const vite_1 = require("vite");
const plugin_react_1 = __importDefault(require("@vitejs/plugin-react"));
const vite_tsconfig_paths_1 = __importDefault(require("vite-tsconfig-paths"));
const vite_plugin_trae_solo_badge_1 = require("vite-plugin-trae-solo-badge");
// https://vite.dev/config/
exports.default = (0, vite_1.defineConfig)({
    plugins: [
        (0, plugin_react_1.default)({
            babel: {
                plugins: [
                    'react-dev-locator',
                ],
            },
        }),
        (0, vite_plugin_trae_solo_badge_1.traeBadgePlugin)({
            variant: 'dark',
            position: 'bottom-right',
            prodOnly: true,
            clickable: true,
            clickUrl: 'https://www.trae.ai/solo?showJoin=1',
            autoTheme: true,
            autoThemeTarget: '#root'
        }),
        (0, vite_tsconfig_paths_1.default)()
    ],
});
//# sourceMappingURL=vite.config.js.map