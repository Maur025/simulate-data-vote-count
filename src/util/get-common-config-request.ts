import z, { any, object, record, string } from 'zod';
import { enum as enum_ } from 'zod';

const Method = enum_(['POST', 'GET', 'PUT']);

const ConfigRequest = object({
	method: Method,
	headers: record(string(), string()).optional(),
	body: record(string(), any()).optional(),
});

type ConfigRequest = z.infer<typeof ConfigRequest>;

export const getCommonConfigRequest = (request: ConfigRequest): RequestInit => {
	const { method, headers, body } = ConfigRequest.parse(request);
	const extraHeaders = !headers ? {} : headers;

	return {
		method: method,
		headers: {
			'Content-Type': 'application/json',
			...extraHeaders,
		},
		body: method !== 'GET' ? JSON.stringify(body) : undefined,
	};
};
