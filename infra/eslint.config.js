import {baseConfig} from "@personal-site/shared/config/eslint.base.js";

export default baseConfig({tsconfigRootDir: import.meta.dirname, allowedPackages: ["@personal-site/shared"]});
