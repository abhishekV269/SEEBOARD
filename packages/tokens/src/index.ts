// Purpose: Typed design token exports for @seeboard/tokens.

export interface ColorTokens {
  ground: string;
  surface: string;
  subtle: string;
  ink: string;
  inkSecondary: string;
  accent: string;
  accentHover: string;
  dangerSolid: string;
}

export interface RadiusTokens {
  control: string;
  card: string;
  pill: string;
}

export interface DesignTokens {
  color: ColorTokens;
  radius: RadiusTokens;
  touchTargetMin: string;
}

export const designTokens: DesignTokens = {
  color: {
    ground: "#F5F6F8",
    surface: "#FFFFFF",
    subtle: "#ECEEF2",
    ink: "#12161C",
    inkSecondary: "#525B68",
    accent: "#3B4FD8",
    accentHover: "#2F40B8",
    dangerSolid: "#B91C1C",
  },
  radius: {
    control: "8px",
    card: "14px",
    pill: "9999px",
  },
  touchTargetMin: "44px",
};

export const tokenPackageName = "@seeboard/tokens" as const;
