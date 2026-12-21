// Purpose: Storybook global preview configuration loading SEEBOARD design tokens and Tailwind styles.
import type { Preview } from "@storybook/react";
import "../src/styles.css";

const preview: Preview = {
  parameters: {
    backgrounds: {
      default: "seeboard-ground",
      values: [
        { name: "seeboard-ground", value: "#F5F6F8" },
        { name: "seeboard-surface", value: "#FFFFFF" },
      ],
    },
    a11y: {
      config: {},
    },
  },
};

export default preview;
