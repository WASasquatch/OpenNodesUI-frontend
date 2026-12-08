import os
import re
import subprocess
from pathlib import Path

REPO = Path(os.environ.get("FRONTEND_DIR") or Path(__file__).resolve().parents[2])


def edit(rel, pairs):
    path = REPO / rel
    text = path.read_text(encoding="utf-8")
    for old, new in pairs:
        if isinstance(old, re.Pattern):
            found = old.findall(text)
            if len(found) != 1:
                raise SystemExit(f"{rel}: expected one match for {old.pattern[:70]!r}, found {len(found)}")
            text = old.sub(new if callable(new) else (lambda _: new), text)
        else:
            if text.count(old) != 1:
                raise SystemExit(f"{rel}: expected one match for {old[:70]!r}, found {text.count(old)}")
            text = text.replace(old, new)
    path.write_text(text, encoding="utf-8", newline="\n")


def piece(name, files):
    diff = subprocess.run(["git", "diff", "--", *files], cwd=REPO, capture_output=True, text=True, check=True).stdout
    (REPO / "opennodes/strip/pieces" / name).write_text(diff, encoding="utf-8", newline="\n")
    removed = sum(1 for line in diff.split("\n") if line.startswith("-") and not line.startswith("---"))
    added = sum(1 for line in diff.split("\n") if line.startswith("+") and not line.startswith("+++"))
    print(f"{name}: -{removed} +{added}")


def block(start):
    return re.compile(re.escape(start) + r".*?\n  \},?\n", re.S)


SETTING_IDS = [
    "Comfy.Agent.CrdtDebug.Level",
    "Comfy.Cloud.AskBeforeCompatibilityCheck",
    "Comfy.Desktop.CloudNotificationShown",
    "Comfy.NodeBadge.ShowApiPricing",
    "Comfy.Notification.ShowVersionUpdates",
    "Comfy.Extension.SeenAgentExtensions",
    "Comfy.Release.Version",
    "Comfy.Release.Status",
    "Comfy.Release.Timestamp",
    "Comfy.PartnerNodesEducation.Dismissed",
]
edit("src/platform/settings/constants/coreSettings.ts", [(block(f"  {{\n    id: '{setting}',\n"), "") for setting in SETTING_IDS] + [
    (
        "    defaultValue: false,\n    defaultsByInstallVersion: { '1.41.0': isCloud || isDesktop },\n    sortOrder: 100,\n",
        "    defaultValue: true,\n    sortOrder: 100,\n",
    ),
    (
        re.compile(r"^import \{ ([^}]*) \} from '@/platform/distribution/types'\n", re.M),
        lambda found: "import { "
        + ", ".join(name for name in found.group(1).split(", ") if name != "isDesktop")
        + " } from '@/platform/distribution/types'\n",
    ),
    (
        "    id: 'Comfy.ColorPalette',\n    name: 'The active color palette id',\n    type: 'hidden',\n    defaultValue: 'dark',\n",
        "    id: 'Comfy.ColorPalette',\n    name: 'The active color palette id',\n    type: 'hidden',\n    defaultValue: 'opennodes-dark',\n",
    ),
])
edit("src/platform/settings/composables/useSettingUI.ts", [
    (re.compile(r"  const creditsPanel: SettingPanelItem = \{.*?\n  \}\n\n  const userPanel: SettingPanelItem = \{.*?\n  \}\n\n", re.S), ""),
    ("    aboutPanel,\n    creditsPanel,\n    userPanel,\n", "    aboutPanel,\n"),
    ("        translateCategory(userPanel.node),\n", ""),
])
piece("02-settings.patch", ["src/platform/settings/constants/coreSettings.ts", "src/platform/settings/composables/useSettingUI.ts"])

STORE = "src/platform/workflow/templates/repositories/workflowTemplatesStore.ts"
edit(STORE, [
    (
        "      coreTemplates.value.forEach((category) => {\n        category.templates.forEach((template) => {\n",
        "      coreTemplates.value.forEach((category) => {\n        category.templates.forEach((template) => {\n          if ((template as { openSource?: boolean }).openSource === false) return\n",
    ),
    (
        "      const partnerNodeCount = enhancedTemplates.value.filter(\n        (t) => t.isPartnerNode\n      ).length\n\n"
        "      const partnerNodesItem = virtualNavItem('partner-nodes')\n"
        "      if (partnerNodeCount > 0 && partnerNodesItem) items.push(partnerNodesItem)\n\n",
        "",
    ),
])
edit("src/platform/workflow/templates/components/TemplateFilterControls.vue", [
    (re.compile(r'  <AppMultiSelect\n    v-model="selectedRunsOn".*?\n  />\n\n?', re.S), ""),
    ("  runsOnOptions,\n  sortOptions,\n", "  sortOptions,\n"),
    ("  useCaseFilterLabel,\n  runsOnFilterLabel,\n", "  useCaseFilterLabel,\n"),
    (
        "const selectedRunsOn = defineModel<SelectOption[]>('selectedRunsOn', {\n",
        "defineModel<SelectOption[]>('selectedRunsOn', {\n",
    ),
])
CATALOG = "src/platform/workflow/templates/composables/useCatalogTemplateSource.ts"
edit(CATALOG, [
    ("const CATALOG_TEMPLATES_FLAG = 'catalog_templates_enabled'\n", ""),
    (
        re.compile(r"(export async function watchCatalogTemplatesFlag\(\): Promise<void> \{\n  if \(!isCloud\) return\n).*?\n\}\n", re.S),
        lambda found: found.group(1) + "  flagEnabled = false\n}\n",
    ),
])
piece("03-templates.patch", [STORE, "src/platform/workflow/templates/components/TemplateFilterControls.vue", CATALOG])

HELP = "src/components/helpcenter/HelpCenterMenuContent.vue"
edit(HELP, [
    (re.compile(r"    \{\n      key: 'feedback',.*?\n    \},\n", re.S), ""),
    (re.compile(r"    \{\n      key: 'ask-agent',.*?\n    \},\n", re.S), ""),
    (re.compile(r"    \{\n      key: 'help',.*?\n    \},\n", re.S), ""),
    (re.compile(r"    \{\n      key: 'discord',.*?\n    \},\n", re.S), ""),
    (re.compile(r"    \{\n      key: 'github',.*?\n    \}\n", re.S), ""),
    (re.compile(r"  // Update ComfyUI - only.*?\n  \}\n", re.S), ""),
    ("import { buildFeedbackTypeformUrl } from '@/platform/support/config'\n", ""),
    (
        "let isMenuMounted = true\nonBeforeUnmount(() => {\n  isMenuMounted = false\n",
        "onBeforeUnmount(() => {\n",
    ),
    ("const composerStore = useAgentComposerStore()\n", ""),
    ("const { isNewManagerUI } = useManagerState()\n", ""),
    (
        "import { isCloud, isDesktop, isNightly } from '@/platform/distribution/types'\n",
        "import { isCloud, isDesktop } from '@/platform/distribution/types'\n",
    ),
    ("import { getErrorMessage } from '@comfyorg/shared-frontend-utils/errorUtil'\n", ""),
    ("import { useManagerState } from '@/platform/customNodes/manager/composables/useManagerState'\n", ""),
    ("import { useComfyManagerService } from '@/platform/customNodes/manager/services/comfyManagerService'\n", ""),
    ("import { useAgentComposerStore } from '@/workbench/extensions/agent/stores/agent/agentComposerStore'\n", ""),
    ("import { useToast } from '@/components/ui/toast/toastStore'\n", ""),
    ("const toast = useToast()\n", ""),
    (re.compile(r"const onUpdateComfyUI = async \(\): Promise<void> => \{\n.*?\n\}\n\n", re.S), ""),
])
piece("04-help.patch", [HELP])

edit("src/App.vue", [
    ("import { useConflictDetection } from '@/platform/customNodes/manager/composables/useConflictDetection'\n", ""),
    ("const conflictDetection = useConflictDetection()\n", ""),
    (re.compile(r"\n  // Initialize conflict detection in background\n  // This runs async and doesn't block UI setup\n  void conflictDetection\.initializeConflictDetection\(\)\n"), "\n"),
])
piece("05-registry.patch", ["src/App.vue"])

REPO_URL = "https://github.com/WASasquatch/OpenNodesUI"
DISCORD_URL = "https://discord.gg/y7FRDaNNun"
edit("src/composables/useExternalLink.ts", [
    (
        "    discord: 'https://discord.com/invite/comfyorg',\n"
        "    github: 'https://github.com/Comfy-Org/ComfyUI',\n"
        "    githubIssues: 'https://github.com/Comfy-Org/ComfyUI/issues',\n"
        "    githubFrontend: 'https://github.com/Comfy-Org/ComfyUI_frontend',\n",
        f"    discord: '{DISCORD_URL}',\n"
        f"    github: '{REPO_URL}',\n"
        f"    githubIssues: '{REPO_URL}/issues',\n"
        f"    githubFrontend: '{REPO_URL}',\n",
    ),
    ("    forum: 'https://forum.comfy.org/',\n", f"    forum: '{REPO_URL}/discussions',\n"),
])
edit("src/composables/useCoreCommands.ts", [
    ("        window.open(staticUrls.githubIssues, '_blank')\n", "        window.open(staticUrls.github, '_blank')\n"),
    (re.compile(r"    \{\n      id: 'Comfy\.Help\.OpenComfyUIForum',.*?\n    \},\n", re.S), ""),
])
edit("src/constants/coreMenuCommands.ts", [
    (
        "      'Comfy.Help.OpenComfyOrgDiscord',\n      'Comfy.Help.OpenComfyUIForum'\n",
        "      'Comfy.Help.OpenComfyOrgDiscord'\n",
    ),
    ("  [['Help'], ['Comfy.Help.AboutComfyUI', 'Comfy.ContactSupport']]", "  [['Help'], ['Comfy.Help.AboutComfyUI']]"),
])
edit("src/stores/aboutPanelStore.ts", [
    (re.compile(r",\n    \{\n      label: 'ComfyOrg',.*?\n    \}(?=\n  \]\))", re.S), ""),
    (
        "      url: isCloud\n        ? productLink('https://comfy.org/', 'about_panel')\n        : staticUrls.github,\n",
        "      url: staticUrls.github,\n",
    ),
    ("import { productLink } from '@/platform/links/productLink'\n", ""),
])
edit("src/platform/support/config.ts", [
    (
        re.compile(r"const SUPPORT_FORM_URLS = \{.*?\n\} as const\n", re.S),
        "const SUPPORT_FORM_URLS = {\n"
        f"  billing: '{REPO_URL}/issues',\n"
        f"  bug: '{REPO_URL}/issues/new',\n"
        f"  question: '{DISCORD_URL}'\n"
        "} as const\n",
    ),
])
PRESETS = "packages/theme-core/src/builtInThemePresets.ts"
edit(PRESETS, [
    (
        "import nord from './presets/nord.json' with { type: 'json' }\n",
        "import nord from './presets/nord.json' with { type: 'json' }\n"
        "import opennodesDark from './presets/opennodes-dark.json' with { type: 'json' }\n"
        "import opennodesLight from './presets/opennodes-light.json' with { type: 'json' }\n",
    ),
    (
        "export const BUILT_IN_THEME_PRESETS: ThemePresets = {\n",
        "export const BUILT_IN_THEME_PRESETS: ThemePresets = {\n"
        "  'opennodes-dark': opennodesDark,\n"
        "  'opennodes-light': opennodesLight,\n",
    ),
    (
        "export const DEFAULT_THEME_PRESET: CompletedThemePreset = dark\n"
        "export const DEFAULT_DARK_THEME_PRESET: CompletedThemePreset = dark\n"
        "export const DEFAULT_LIGHT_THEME_PRESET: CompletedThemePreset = light\n",
        "export const DEFAULT_THEME_PRESET: CompletedThemePreset = opennodesDark\n"
        "export const DEFAULT_DARK_THEME_PRESET: CompletedThemePreset = opennodesDark\n"
        "export const DEFAULT_LIGHT_THEME_PRESET: CompletedThemePreset = opennodesLight\n",
    ),
])
piece("07-theme.patch", [PRESETS])

NAMES = {
    "src/scripts/defaultGraph.ts": [("      widgets_values: ['ComfyUI']\n", "      widgets_values: ['OpenNodes']\n")],
    "src/components/sidebar/ComfyMenuButton.vue": [('alt="ComfyUI Logo"', 'alt="OpenNodes UI Logo"')],
    "src/extensions/core/webcamCapture.ts": [("if you are not accessing ComfyUI on localhost", "if you are not accessing OpenNodes UI on localhost")],
    "src/platform/localUsers/UserSelectView.vue": [('<h1 class="my-2.5 mb-7 font-normal">ComfyUI</h1>', '<h1 class="my-2.5 mb-7 font-normal">OpenNodes UI</h1>')],
    "src/platform/customNodes/manager/services/comfyManagerService.ts": [
        ("const errorContext = 'Updating ComfyUI'", "const errorContext = 'Updating OpenNodes UI'"),
        ("const errorContext = 'Rebooting ComfyUI'", "const errorContext = 'Rebooting OpenNodes UI'"),
        ("'Forbidden: Rebooting ComfyUI requires", "'Forbidden: Rebooting OpenNodes UI requires"),
    ],
    "src/utils/errorReportUtil.ts": [("# ComfyUI Error Report", "# OpenNodes UI Error Report")],
    "src/components/dialog/content/ErrorDialogContent.vue": [
        ("const repoOwner = 'comfyanonymous'\nconst repoName = 'ComfyUI'\n", "const repoOwner = 'WASasquatch'\nconst repoName = 'OpenNodesUI'\n"),
    ],
}
for rel, pairs in NAMES.items():
    edit(rel, pairs)
piece("08-names.patch", list(NAMES))

edit(".gitignore", [(re.compile(r"\Z"), ".claude/\n.agents/\n.amp/\n.cursor/\n.vscode/\n.mcp.json\n")])
piece("09-ignore.patch", [".gitignore"])

piece("06-links.patch", [
    "src/composables/useExternalLink.ts",
    "src/composables/useCoreCommands.ts",
    "src/constants/coreMenuCommands.ts",
    "src/stores/aboutPanelStore.ts",
    "src/platform/support/config.ts",
])

