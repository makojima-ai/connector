#!/usr/bin/env node
// Runs the connector on your computer. Your assistant starts it and talks to it directly, without a network.
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { connector } from "./connector.mjs";
import { files, version } from "./files.mjs";

serveStdio(await connector(files, version));
