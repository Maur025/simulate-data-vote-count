import z, { string } from 'zod';
import { BaseData } from '../base-data';

export const LoginResponse = BaseData.extend({
	token: string(),
});

export type LoginResponse = z.infer<typeof LoginResponse>;
