import "dotenv/config";
import "@src/config/args";
import { getAllTablesAndDivide } from "./get-all-table-and-divide";
import { assignDelegateToTable } from "./assign-delegate-to-table";
import { appArgs } from "@src/config/args";
import { loggerInfo } from "@maur025/core-logger";
import { simulateVotes } from "./simulate-votes";

const { FROM, TO } = appArgs;

loggerInfo(`Starting with args: FROM=${FROM}, TO=${TO}`);
// only run, when data json not initialized
// await getAllTablesAndDivide();

// await assignDelegateToTable();

await simulateVotes();
