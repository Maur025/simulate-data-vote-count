import { loggerDebug, loggerError, loggerInfo } from '@maur025/core-logger';
import { env } from './config/env';
import { handleHttpResponse } from './util/handle-http-response';
import { InitialsEnum, OptionResponse } from './dto/response/option-response';
import { ResultRequest } from './dto/request/result-request';
import { appArgs } from './config/args';
import { promises } from 'node:fs';
import { TableBatchData } from './dto/table-batch-data';
import { getCommonConfigRequest } from './util/get-common-config-request';
import { BaseData } from './dto/base-data';
import { LoginResponse } from './dto/response/login-response';
import { simulateDelay } from './util/simulate-delay';
import path from 'node:path';
import { ApiResponse } from './dto/response/api-response';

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

	const imagePath = path.join(process.cwd(), 'acta.jpg');
	const fileBuffer = await promises.readFile(imagePath);

	const imageBlob = new Blob([fileBuffer], { type: 'image/jpeg' });

	for (let index = FROM; index <= TO; index++) {
		const fileName: string = `table-batch-${index}-to-register.json`;
		const raw = await promises.readFile(fileName, 'utf-8');
		const tableBatchData: TableBatchData[] = JSON.parse(raw);

		let count = 0;

		for (const tableData of tableBatchData) {
			const resultList: ResultRequest[] = getResultTotals(
				optionMap,
				tableData.tableTotalEnabled
			);

			await saveResult(
				{
					mesaId: tableData.tableId,
					delegadoId: tableData.delegateId,
					resultados: resultList,
				},
				{
					usuario: tableData.delegateDocumentOrNumber ?? '',
					password: tableData.delegatePhoneNumber ?? '',
				},
				imageBlob
			);

			count++;

			if (count % 50 === 0) {
				await simulateDelay(0.5);
			}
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

const saveResult = async (
	payload: Record<string, unknown>,
	loginPayload: Record<string, string>,
	imageBlob: Blob
): Promise<void> => {
	loggerDebug(`SAVING VOTE RESULT`);

	const loginResponse = await delegateLogin(loginPayload);

	if (!loginResponse) {
		return;
	}

	await simulateDelay(0.1);
	loggerInfo(`Logged in as ${loginPayload.usuario}`);

	const isResultCountSaved = await resultCountsSave(
		payload,
		loginResponse?.token
	);

	if (!isResultCountSaved) {
		return;
	}

	await simulateDelay(0.1);
	loggerInfo(`Saving result for table ${payload.mesaId}`);

	const isImageSaved = await resultImageFileSave(
		payload,
		imageBlob,
		loginResponse?.token
	);

	if (!isImageSaved) {
		return;
	}

	await simulateDelay(0.1);
	loggerInfo(`Image saved`);

	loggerInfo(`VOTE RESULT SAVED`);
};

const delegateLogin = async (
	loginPayload: Record<string, string>
): Promise<LoginResponse | undefined> => {
	let loginApiResponse: ApiResponse<LoginResponse> | undefined = undefined;

	try {
		const loginResponse = await fetch(
			`${DB_URL}/auth/login`,
			getCommonConfigRequest({ method: 'POST', body: loginPayload })
		);

		loginApiResponse = await handleHttpResponse<LoginResponse>(loginResponse);
	} catch {
		loggerError(`Login failed for user ${loginPayload.usuario}`);
	}

	return loginApiResponse?.data;
};

const resultCountsSave = async (
	payload: Record<string, unknown>,
	token: string
): Promise<boolean> => {
	try {
		const response = await fetch(
			`${DB_URL}/resultado/registrarResultadoMesa`,
			getCommonConfigRequest({
				method: 'POST',
				body: payload,
				headers: {
					Authorization: `Bearer ${token}`,
				},
			})
		);

		await handleHttpResponse<BaseData>(response);
		return true;
	} catch (error) {
		loggerError(`Error saving result for table ${payload.mesaId}: ${error}`);
		return false;
	}
};

const resultImageFileSave = async (
	payload: Record<string, unknown>,
	imageBlob: Blob,
	token: string
): Promise<boolean> => {
	const form = new FormData();

	form.append('file', imageBlob, 'acta.jpg');
	form.append('registradorId', payload.delegadoId);
	form.append('mesaId', payload.mesaId);
	form.append('descripcion', 'Acta de resultados');

	try {
		const saveFileResponse = await fetch(`${DB_URL}/imagen-resultado/nuevo`, {
			method: 'POST',
			body: form,
			headers: {
				Authorization: `Bearer ${token}`,
			},
		});

		await handleHttpResponse<BaseData>(saveFileResponse);

		return true;
	} catch (error) {
		loggerError(`Error saving image for table ${payload.mesaId}: ${error}`);
		return false;
	}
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
