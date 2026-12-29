import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
const root=dirname(fileURLToPath(import.meta.url));
export default defineConfig({
 plugins:[tailwindcss()],
 resolve:{alias:{"@":resolve(root,"src")}},
 server:{proxy:{"/api":{target:"http://localhost:4000",changeOrigin:true},"/socket.io":{target:"http://localhost:4000",ws:true,changeOrigin:true}}}
});
