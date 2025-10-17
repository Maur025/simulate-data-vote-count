import { loggerDebug, loggerError, loggerInfo } from '@maur025/core-logger';
import { env } from './config/env';
import { handleHttpResponse } from './util/handle-http-response';
import { InitialsEnum, OptionResponse } from './dto/response/option-response';
import { ResultRequest } from './dto/request/result-request';
import { appArgs } from './config/args';
import { promises } from 'node:fs';
import { TableBatchData } from './dto/table-batch-data';
import { getCommonConfigRequest } from './util/get-common-config-request';

const { FROM, TO } = appArgs;
const { DB_URL } = env;

export const simulateVotes = async (): Promise<void> => {
	if (!FROM || !TO) {
		loggerError('--from or --to not defined');
		return;
	}

	if (isNaN(FROM) || isNaN(TO)) {
		loggerError(`--from and --to should is numbers`);

		return;
	}

	const optionResponseList = await getOptions();
	const optionMap = getOptionMap(optionResponseList);
	console.log(optionMap);

	for (let index = FROM; index <= TO; index++) {
		const fileName: string = `table-batch-${index}-to-register.json`;
		const raw = await promises.readFile(fileName, 'utf-8');
		const tableBatchData: TableBatchData[] = JSON.parse(raw);

		for (const tableData of tableBatchData) {
			const resultList: ResultRequest[] = getResultTotals(
				optionMap,
				tableData.tableTotalEnabled
			);

			console.log(resultList);
		}
	}

	loggerInfo('Simulating votes...');
};

const getOptions = async (): Promise<OptionResponse[]> => {
	const response = await fetch(
		`${DB_URL}/opcion`,
		getCommonConfigRequest({ method: 'GET' })
	);

	const responseData = await handleHttpResponse<OptionResponse[]>(response);

	return responseData.data;
};

const saveResult = async (payload: Record<string, string>): Promise<void> => {
	const response = await fetch(
		`${DB_URL}/registrarResultadoMesa`,
		getCommonConfigRequest({ method: 'POST', body: payload })
	);
};

const getResultTotals = (
	optionMap: Map<InitialsEnum, string>,
	tableTotalEnabled: number
): ResultRequest[] => {
	const totals = new Map<string, number>();

	for (let index: number = 1; index <= tableTotalEnabled; index++) {
		const optionId = getRandomOption(optionMap);
		if (!optionId) {
			continue;
		}

		if (totals.has(optionId)) {
			const currentTotal = totals.get(optionId)!;

			const newTotal = currentTotal + 1;
			totals.set(optionId, newTotal);
		} else {
			totals.set(optionId, 1);
		}
	}

	const resultRequestList: ResultRequest[] = [];

	for (const [optionId, votos] of totals) {
		resultRequestList.push({ opcionId: optionId, votos });
	}

	return resultRequestList;
};

const getRandomOption = (
	optionMap: Map<InitialsEnum, string>
): string | undefined => {
	const randomNumber = Math.floor(Math.random() * 100) + 1;
	let optionId: string | undefined = undefined;

	if (randomNumber > 0 && randomNumber <= 15) {
		optionId = optionMap.get('BLANCO');
	}

	if (randomNumber > 15 && randomNumber <= 47) {
		optionId = optionMap.get('PDC');
	}

	if (randomNumber > 47 && randomNumber <= 79) {
		optionId = optionMap.get('LIBRE');
	}

	if (randomNumber > 79 && randomNumber <= 100) {
		optionId = optionMap.get('NULO');
	}

	return optionId;
};

const getOptionMap = (options: OptionResponse[]): Map<InitialsEnum, string> => {
	const optionMap = new Map<InitialsEnum, string>();

	for (const option of options) {
		optionMap.set(option.sigla, option.id);
	}

	return optionMap;
};
