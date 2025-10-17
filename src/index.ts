import 'dotenv/config';
import '@src/config/args';
import { getAllTablesAndDivide } from './get-all-table-and-divide';
import { assignDelegateToTable } from './assign-delegate-to-table';
import { appArgs } from '@src/config/args';
import { loggerInfo, loggerWarn } from '@maur025/core-logger';
import { simulateVotes } from './simulate-votes';
import { existsSync, writeFileSync, promises } from 'node:fs';
import { SimulateVoteApp } from './dto/simulate-vote-app';

const { FROM, TO } = appArgs;

loggerInfo(`Starting with args: FROM=${FROM}, TO=${TO}`);

const fileAppLogName = `simulate-vote-app-from-${FROM}-to-${TO}.json`;

if (existsSync(fileAppLogName)) {
	loggerInfo(`APP LOG FILE EXISTS, reading values...`);
} else {
	loggerWarn(`App log file DOES NOT EXIST, creating new one...`);

	writeFileSync(
		fileAppLogName,
		JSON.stringify(
			{
				rangeFrom: FROM,
				rangeTo: TO,
				startedAt: new Date().toISOString(),
				isTableInitialized: false,
				isDelegateAssigned: false,
			},
			null,
			2
		),
		{ encoding: 'utf-8' }
	);
}

const initializeAppProcess = async (): Promise<void> => {
	const rawAppLog = await promises.readFile(fileAppLogName, 'utf-8');
	const appDataLog = JSON.parse(rawAppLog);

	const { isTableInitialized, isDelegateAssigned } =
		SimulateVoteApp.parse(appDataLog);

	const appDataLogWithUpdates: SimulateVoteApp = { ...appDataLog };

	if (!isTableInitialized) {
		loggerInfo(`INITIALIZING TABLE DATA...`);
		let errorCount = 0;

		for (let index = FROM; index <= TO; index++) {
			const fileTableInitName = `table-batch-${index}-register.json`;

			if (!existsSync(fileTableInitName)) {
				errorCount++;
			}
		}

		if (errorCount > 0) {
			loggerInfo(`INITIALIZING TABLE DATA ...`);
			const someErrorOccurred = await getAllTablesAndDivide();
			appDataLogWithUpdates.isTableInitialized = !someErrorOccurred;
		} else {
			loggerInfo(`table data INITIALIZED, SKIPPING...`);
		}
	} else {
		loggerInfo(`table data INITIALIZED, SKIPPING...`);
	}

	if (!isDelegateAssigned) {
		loggerInfo(`INITIALIZING DELEGATE ASSIGNMENT...`);
		let tryingCount = 0;
		const maxTries = 3;

		let errorOccurred = 1;

		while (errorOccurred > 0 && tryingCount < maxTries) {
			loggerInfo(
				`TRYING TO ASSIGN DELEGATES, ATTEMPT ${
					tryingCount + 1
				} of ${maxTries}...`
			);

			errorOccurred = await assignDelegateToTable();
		}

		if (errorOccurred === 0) {
			appDataLogWithUpdates.isDelegateAssigned = true;
		}
	} else {
		loggerInfo(`delegate ASSIGNED, SKIPPING...`);
	}

	await promises.writeFile(
		fileAppLogName,
		JSON.stringify(appDataLogWithUpdates, null, 2),
		{ encoding: 'utf-8' }
	);

	await simulateVotes();
};

await initializeAppProcess();
