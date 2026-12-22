import { defineConfig } from "@playwright/test";
const directory=process.env.RECUE_E2E_DATA_DIR||".recue/e2e-"+Date.now();
process.env.RECUE_E2E_DATA_DIR=directory;
process.env.RECUE_DATA_DIR=directory;
export default defineConfig({
  testDir:"./e2e",
  workers:1,
  timeout:90000,
  use:{baseURL:"http://127.0.0.1:3100",channel:"msedge"},
  webServer:{
    command:"npm run dev -- --port 3100",
    url:"http://127.0.0.1:3100",
    timeout:120000,
    env:{RECUE_LOCAL_PREVIEW:"1",RECUE_DATA_DIR:directory,RECUE_NEXT_DIST_DIR:".next-test"}
  }
});
