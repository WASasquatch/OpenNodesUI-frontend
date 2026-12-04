export const WORKSPACE_STORAGE_KEYS: any = {
  // sessionStorage keys (cleared on browser close)
  CURRENT_WORKSPACE: 'Comfy.Workspace.Current',
  TOKEN: 'Comfy.Workspace.Token',
  EXPIRES_AT: 'Comfy.Workspace.ExpiresAt',
  OWNER_UID: 'Comfy.Workspace.OwnerUid',
  SWITCH_TARGET_ID: 'Comfy.Workspace.SwitchTargetId',
  DEPLOYMENT_LINK_SWITCH: 'Comfy.Workspace.DeploymentLinkSwitch',
  // localStorage key (persists across browser sessions)
  LAST_WORKSPACE_ID: 'Comfy.Workspace.LastWorkspaceId',
  DEPLOYMENT_HINT_PREFIX: 'Comfy.Workspace.DeploymentHint.',
  UNCONFIRMED_CLOUD_HINT_PREFIX: 'Comfy.Workspace.UnconfirmedCloudHint.'
} as const
