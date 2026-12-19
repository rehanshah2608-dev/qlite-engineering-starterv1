#!/usr/bin/env node
import { runQPM } from "./index.js";
try { console.log(await runQPM(process.argv.slice(2))); }
catch (error) { console.error(error instanceof Error ? error.message : String(error)); process.exitCode=1; }
