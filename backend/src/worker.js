import { httpServerHandler } from "cloudflare:node";
import app from "./server.js";

const WORKER_PORT = 8080;

app.listen(WORKER_PORT);

export default httpServerHandler({ port: WORKER_PORT });
