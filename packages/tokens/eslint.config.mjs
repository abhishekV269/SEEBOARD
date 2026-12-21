// Purpose: ESLint flat configuration for the @seeboard/tokens package.
import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(js.configs.recommended, ...tseslint.configs.recommended);
