import adminConfig from "./admin.json";
import webConfig from "./web.json";

const MAIN_DOMAIN = process.env.NEXT_PUBLIC_MAIN_DOMAIN || "jogabola.app";

export { adminConfig, webConfig, MAIN_DOMAIN };
